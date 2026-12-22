"""Scaffold the StellaJun hexagonal + clean + DDD layout into a target domain folder.

Creates the target folder if needed, every layout folder with an __init__.py, and one template
file per folder named after the target (abc -> abc_dto.py with `class AbcDto`).
Existing files are never modified.

Layers (dependencies point inward only): adapter -> use_cases -> domain.
"""

from __future__ import annotations

import argparse
import ast
import re
import sys
from pathlib import Path

# Package folders created under the target, relative to it.
LAYOUT: tuple[str, ...] = (
    # Hexagonal driving side: HTTP API and agent entry points.
    "adapter/inbound/agent",
    "adapter/inbound/api/v1/presenter",
    "adapter/inbound/api/v1/router",
    "adapter/inbound/api/v1/schema",
    "adapter/inbound/api/v1/view_model",
    # Hexagonal driven side: database, files and external APIs.
    "adapter/outbound/gateway",
    "adapter/outbound/mapper",
    "adapter/outbound/orm",
    "adapter/outbound/repository",
    # DDD domain model: no framework or I/O code.
    "domain/constants",
    "domain/entities",
    "domain/events",
    "domain/exceptions",
    "domain/services",
    "domain/strategies",
    "domain/vos",
    # Clean application layer: use cases and the ports they own.
    "use_cases/dtos",
    "use_cases/interactors",
    "use_cases/ports/input",
    "use_cases/ports/output",
    "data",
    "tests/integration",
    "tests/unit",
)

# Template files per folder: (folder, file name pattern). Every file gets a class named after the
# file in PascalCase with an empty __init__ (abc_dto.py -> class AbcDto).
TEMPLATE_FILES: tuple[tuple[str, str], ...] = (
    ("adapter/inbound/agent", "{name}_agent_controller.py"),
    ("adapter/inbound/api/v1/router", "{name}_router.py"),
    ("adapter/inbound/api/v1/schema", "{name}_schema.py"),
    ("adapter/inbound/api/v1/presenter", "{name}_presenter.py"),
    ("adapter/inbound/api/v1/view_model", "{name}_view_model.py"),
    ("adapter/outbound/gateway", "{name}_gateway.py"),
    ("adapter/outbound/mapper", "{name}_mapper.py"),
    ("adapter/outbound/orm", "{name}_orm.py"),
    ("adapter/outbound/repository", "supabase_{name}_repository.py"),
    ("domain/constants", "{name}_constants.py"),
    ("domain/entities", "{name}_entity.py"),
    ("domain/events", "{name}_event.py"),
    ("domain/exceptions", "{name}_exception.py"),
    ("domain/services", "{name}_service.py"),
    ("domain/strategies", "{name}_strategy.py"),
    ("domain/vos", "{name}_vo.py"),
    ("use_cases/dtos", "{name}_dto.py"),
    ("use_cases/interactors", "{name}_interactor.py"),
    ("use_cases/ports/input", "{name}_use_case.py"),
    ("use_cases/ports/output", "{name}_gateway_port.py"),
    ("use_cases/ports/output", "{name}_output_port.py"),
    ("use_cases/ports/output", "{name}_repository_port.py"),
)

SKIPPED_DIRS = {".git", ".venv", "venv", "__pycache__", "node_modules"}
DOMAIN_NAME = re.compile(r"^[a-z][a-z0-9]*(_[a-z0-9]+)*$")


def is_link(path: Path) -> bool:
    """Symlinks and Windows junctions are refused so writes never escape the project."""
    is_junction = getattr(path, "is_junction", None)
    return path.is_symlink() or bool(is_junction and is_junction())


def project_root() -> Path:
    """Walk up from this script to the folder that contains .git."""
    for candidate in Path(__file__).resolve().parents:
        if (candidate / ".git").exists():
            return candidate
    raise ValueError("Project root (.git) not found; pass --root.")


def new_target(root: Path, target: str) -> Path:
    """A project-relative path that does not exist yet; its parent folder must already exist."""
    path = root / Path(target)
    parent = path.parent
    if not parent.is_dir():
        raise ValueError(f"Parent folder not found: {parent.relative_to(root)}")
    resolved_parent = parent.resolve(strict=True)
    if not resolved_parent.is_relative_to(root) or any(is_link(p) for p in (parent, *parent.parents) if p.is_relative_to(root)):
        raise ValueError(f"Target must be inside the project without links: {target}")
    return resolved_parent / path.name


def resolve_target(root: Path, target: str) -> Path:
    """Accept a project-relative folder path (created if missing), or a folder name that is unique in the project."""
    direct = root / target
    if not direct.exists() and len(Path(target).parts) > 1:
        return new_target(root, target)
    if direct.is_dir():
        candidates = [direct]
    else:
        candidates = [
            path
            for path in root.rglob(target)
            if path.is_dir() and not SKIPPED_DIRS.intersection(path.relative_to(root).parts)
        ]
    if not candidates:
        raise ValueError(f"Target folder not found: {target}")
    if len(candidates) > 1:
        listed = ", ".join(str(path.relative_to(root)) for path in candidates)
        raise ValueError(f"Target name is ambiguous ({listed}); pass a project-relative path.")
    resolved = candidates[0].resolve(strict=True)
    if is_link(candidates[0]) or not resolved.is_relative_to(root):
        raise ValueError(f"Target must be a real folder inside the project: {target}")
    return resolved


def pascal_case(snake: str) -> str:
    return "".join(part.capitalize() for part in snake.split("_"))


def template_source(file_name: str) -> str:
    """Naming rule: a class named after the file with an empty __init__."""
    return (
        f"class {pascal_case(Path(file_name).stem)}:\n"
        "    def __init__(self):\n"
        "        pass\n"
    )


def scaffold(target: Path) -> tuple[list[Path], list[Path]]:
    name = target.name
    if not DOMAIN_NAME.match(name):
        raise ValueError(f"Domain folder name must be snake_case: {name}")

    created: list[Path] = []
    skipped: list[Path] = []

    # Every folder from the target down to each leaf becomes a package, parents first.
    directories: list[Path] = [target]
    for relative in LAYOUT:
        current = target
        for part in Path(relative).parts:
            current = current / part
            if current not in directories:
                directories.append(current)
    plan: dict[Path, str] = {directory / "__init__.py": "" for directory in directories}
    for folder, pattern in TEMPLATE_FILES:
        file_name = pattern.format(name=name)
        plan[target / folder / file_name] = template_source(file_name)

    # Validate everything before touching the filesystem.
    for directory in directories:
        if is_link(directory) or (directory.exists() and not directory.is_dir()):
            raise ValueError(f"Directory conflict: {directory}")
    for path, source in plan.items():
        if is_link(path) or (path.exists() and not path.is_file()):
            raise ValueError(f"File conflict: {path}")
        ast.parse(source, filename=str(path))

    for directory in directories:
        directory.mkdir(exist_ok=True)
    for path, source in plan.items():
        if path.exists():
            skipped.append(path)
            continue
        # Exclusive creation: never truncate an existing file.
        try:
            with path.open("x", encoding="utf-8", newline="\n") as handle:
                handle.write(source)
            created.append(path)
        except FileExistsError:
            if is_link(path) or not path.is_file():
                raise ValueError(f"File conflict: {path}")
            skipped.append(path)
    return created, skipped


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--target", required=True, help="Existing project-relative path or unique folder name")
    parser.add_argument("--root", type=Path, help="Explicit project root (optional for standalone testing)")
    args = parser.parse_args()
    try:
        root = (args.root if args.root is not None else project_root()).resolve(strict=True)
        if not root.is_dir():
            raise ValueError("Project root must be a directory.")
        target = resolve_target(root, args.target)
        created, skipped = scaffold(target)
        print(f"Target: {target.relative_to(root)}")
        for path in created:
            print(f"CREATED  {path.relative_to(root)}")
        for path in skipped:
            print(f"SKIPPED  {path.relative_to(root)} (existing file preserved)")
        print(f"Done: {len(created)} created, {len(skipped)} preserved.")
        return 0
    except (ValueError, OSError) as error:
        print(f"ERROR: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
