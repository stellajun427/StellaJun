"""Check a domain folder against the hexagonal + clean + DDD rules. Read-only: never edits files.

Rules
  ERROR  layer direction: domain imports nothing outside domain; use_cases imports only use_cases/domain.
  ERROR  broken import: an import inside the domain that points at a missing module, or a relative
         import that leaves the domain folder.
  WARN   framework or I/O library inside domain or use_cases (belongs in an outbound adapter).
  WARN   file name is not snake_case, or a non-empty module has no class named after the file
         (case-insensitive, so KNNStrategy matches knn_strategy.py; dtos/ and schema/ may group classes).
"""

from __future__ import annotations

import argparse
import ast
import re
import sys
from pathlib import Path

LAYERS = ("adapter", "use_cases", "domain")
ALLOWED: dict[str, set[str]] = {
    "domain": {"domain"},
    "use_cases": {"use_cases", "domain"},
    "adapter": {"adapter", "use_cases", "domain"},
}
# Libraries that do I/O or tie code to a framework. Pydantic and the standard library are allowed.
INFRA_LIBRARIES = {
    "fastapi", "starlette", "supabase", "sqlalchemy", "requests", "httpx", "googlemaps",
    "folium", "dotenv", "resend", "csv", "openpyxl",
}
# Reading files with pandas is I/O too; computing with it is tolerated, so it is only reported once per file.
SOFT_INFRA = {"pandas"}
SNAKE = re.compile(r"^[a-z][a-z0-9]*(_[a-z0-9]+)*$")
EXEMPT_CLASS_RULE = ("_router.py", "_controller.py", "__init__.py")
GROUPING_FOLDERS = {"dtos", "schema"}  # one file may hold several request/response shapes


def layer_of(parts: tuple[str, ...]) -> str | None:
    return parts[0] if parts and parts[0] in LAYERS else None


def module_exists(base: Path) -> bool:
    return base.with_suffix(".py").is_file() or base.is_dir()


def resolve_relative(target: Path, file: Path, node: ast.ImportFrom) -> tuple[Path, tuple[str, ...]] | None:
    """Return the imported path and its parts relative to the target, or None if it leaves the target."""
    package = file.parent
    for _ in range(node.level - 1):
        package = package.parent
    base = package.joinpath(*node.module.split(".")) if node.module else package
    try:
        return base, base.relative_to(target).parts
    except ValueError:
        return None


def check_file(target: Path, dotted_target: str, file: Path) -> list[tuple[str, str]]:
    findings: list[tuple[str, str]] = []
    rel_parts = file.relative_to(target).parts
    layer = layer_of(rel_parts)
    source = file.read_text(encoding="utf-8")
    try:
        tree = ast.parse(source, filename=str(file))
    except SyntaxError as error:
        return [("ERROR", f"syntax error: {error.msg} (line {error.lineno})")]

    soft_reported = False
    for node in ast.walk(tree):
        imported: list[tuple[str, tuple[str, ...] | None]] = []
        if isinstance(node, ast.ImportFrom) and node.level:
            resolved = resolve_relative(target, file, node)
            if resolved is None:
                findings.append(("ERROR", f"line {node.lineno}: relative import '{'.' * node.level}{node.module or ''}' leaves the domain folder"))
                continue
            base, parts = resolved
            if not module_exists(base) and not all(
                module_exists(base / alias.name) for alias in node.names
            ):
                findings.append(("ERROR", f"line {node.lineno}: broken import '{'.' * node.level}{node.module or ''}'"))
            imported.append(("." * node.level + (node.module or ""), parts))
        elif isinstance(node, ast.ImportFrom) and node.module:
            name = node.module
            if name.startswith(dotted_target + "."):
                parts = tuple(name[len(dotted_target) + 1:].split("."))
                base = target.joinpath(*parts)
                if not module_exists(base) and not all(module_exists(base / alias.name) for alias in node.names):
                    findings.append(("ERROR", f"line {node.lineno}: broken import '{name}'"))
                imported.append((name, parts))
            else:
                imported.append((name, None))
        elif isinstance(node, ast.Import):
            imported.extend((alias.name, None) for alias in node.names)
        else:
            continue

        for name, parts in imported:
            if parts is not None:
                other = layer_of(parts)
                if layer and other and other not in ALLOWED[layer]:
                    findings.append(("ERROR", f"line {node.lineno}: {layer} must not import {other} ('{name}')"))
                continue
            top = name.split(".")[0]
            if layer in ("domain", "use_cases"):
                if top in INFRA_LIBRARIES:
                    findings.append(("WARN", f"line {node.lineno}: {layer} imports '{top}' (move it behind an outbound port)"))
                elif top in SOFT_INFRA and not soft_reported:
                    soft_reported = True
                    findings.append(("WARN", f"line {node.lineno}: {layer} imports '{top}' (file reads belong in an outbound adapter)"))

    stem = file.stem
    if not SNAKE.match(stem) and file.name != "__init__.py":
        findings.append(("WARN", "file name is not snake_case"))
    elif (
        source.strip()
        and not file.name.endswith(EXEMPT_CLASS_RULE)
        and not stem.startswith("test_")
        and not GROUPING_FOLDERS.intersection(rel_parts[:-1])
    ):
        expected = "".join(part.capitalize() for part in stem.split("_"))
        classes = {node.name for node in tree.body if isinstance(node, ast.ClassDef)}
        if classes and expected.lower() not in {name.lower() for name in classes}:
            findings.append(("WARN", f"no class '{expected}' named after the file (found: {', '.join(sorted(classes))})"))
    return findings


def dotted_path(root: Path, target: Path) -> str:
    return ".".join(target.relative_to(root).parts)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--target", required=True, help="Project-relative domain folder, e.g. backend/spokes/workspace/seoul")
    parser.add_argument("--root", type=Path, default=Path.cwd(), help="Project root (default: current folder)")
    args = parser.parse_args()
    root = args.root.resolve()
    target = (root / args.target).resolve()
    if not target.is_dir() or not target.is_relative_to(root):
        print(f"ERROR: target folder not found inside the project: {args.target}", file=sys.stderr)
        return 2

    dotted_target = dotted_path(root, target)
    errors = warnings = 0
    for file in sorted(target.rglob("*.py")):
        if "__pycache__" in file.parts:
            continue
        for level, message in check_file(target, dotted_target, file):
            print(f"{level:5}  {file.relative_to(target).as_posix()}: {message}")
            errors += level == "ERROR"
            warnings += level == "WARN"
    print(f"Done: {errors} error(s), {warnings} warning(s) in {target.relative_to(root).as_posix()}")
    return 1 if errors else 0


if __name__ == "__main__":
    raise SystemExit(main())
