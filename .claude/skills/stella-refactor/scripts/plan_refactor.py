"""Inventory an existing domain folder and suggest where each piece goes in the clean layout.

Read-only: prints a migration plan and never edits, moves or deletes files.
The suggestions are heuristics; review them before moving anything.
"""

from __future__ import annotations

import argparse
import ast
import re
import sys
from dataclasses import dataclass, field
from pathlib import Path

CLEAN_TOP = {"adapter", "use_cases", "domain", "tests", "data"}
NETWORK = {"requests", "httpx", "googlemaps", "resend", "urllib", "aiohttp"}
DATABASE = {"supabase", "sqlalchemy", "psycopg", "psycopg2"}
FILES = {"csv", "openpyxl", "folium"}
WEB = {"fastapi", "starlette"}
SKIPPED_DIRS = {"__pycache__", ".venv", "venv", "node_modules"}
REQUEST_NAME = re.compile(r"(Request|Params|Query|Body|Form|Schema)$")
RESPONSE_NAME = re.compile(r"(Result|Response|Data|Dto|Row|Item|Summary|Page|Detail|Info)$")


@dataclass
class FileInfo:
    path: Path
    classes: list[tuple[str, list[str]]] = field(default_factory=list)  # (name, base names)
    functions: list[str] = field(default_factory=list)
    libraries: set[str] = field(default_factory=set)
    has_router: bool = False
    reads_files: bool = False
    has_main_guard: bool = False


def base_names(node: ast.ClassDef) -> list[str]:
    names = []
    for base in node.bases:
        if isinstance(base, ast.Name):
            names.append(base.id)
        elif isinstance(base, ast.Attribute):
            names.append(base.attr)
    return names


def inspect(path: Path) -> FileInfo:
    info = FileInfo(path)
    tree = ast.parse(path.read_text(encoding="utf-8"), filename=str(path))
    for node in tree.body:
        if isinstance(node, ast.ClassDef):
            info.classes.append((node.name, base_names(node)))
        elif isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            info.functions.append(node.name)
        elif isinstance(node, ast.If) and "__main__" in ast.unparse(node.test):
            info.has_main_guard = True
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            info.libraries.update(alias.name.split(".")[0] for alias in node.names)
        elif isinstance(node, ast.ImportFrom) and node.module and not node.level:
            info.libraries.add(node.module.split(".")[0])
        elif isinstance(node, ast.Call):
            func = ast.unparse(node.func)
            if func == "APIRouter":
                info.has_router = True
            if func in ("open", "pd.read_csv", "pd.read_excel", "json.load") or func.endswith((".read_text", ".to_csv", ".save")):
                info.reads_files = True
    return info


def suggest(info: FileInfo, name: str) -> list[tuple[str, str]]:
    """Return (destination, reason) pairs; several pairs mean the file should be split."""
    stem = info.path.stem
    folder = info.path.parent.name
    libs = info.libraries
    out: list[tuple[str, str]] = []

    if stem.startswith("test_"):
        return [(f"tests/unit/{stem}.py", "test file")]
    if stem == "main":
        return [("(keep) main.py", "app entry point: only update the router import path")]
    if info.has_router or stem.endswith("_controller"):
        base = stem.removesuffix("_controller").removesuffix("_router") or name
        return [(f"adapter/inbound/api/v1/router/{base}_router.py", "HTTP routes; keep only HTTP <-> use case code")]

    exceptions = [c for c, bases in info.classes if any(b.endswith(("Exception", "Error")) for b in bases)]
    models = [(c, bases) for c, bases in info.classes if "BaseModel" in bases or any(b.endswith("Model") for b in bases)]
    for cls in exceptions:
        out.append((f"domain/exceptions/{name}_exception.py", f"{cls}: domain error"))

    if DATABASE & libs:
        out.append((f"adapter/outbound/repository/supabase_{name}_repository.py", f"database access ({', '.join(sorted(DATABASE & libs))}) + output port"))
    if NETWORK & libs:
        out.append((f"adapter/outbound/gateway/{name}_gateway.py", f"external API ({', '.join(sorted(NETWORK & libs))}) + output port"))
    if (FILES & libs) or info.reads_files:
        out.append((f"adapter/outbound/gateway/{name}_gateway.py", "file / map I/O + output port"))

    if folder in ("strategy", "strategies") or stem.endswith("_strategy"):
        out.append((f"domain/strategies/{stem}.py", "interchangeable algorithm"))
    elif folder in ("handler", "handlers", "builder", "builders", "policy") or stem.endswith(("_handler", "_builder", "_policy")):
        out.append((f"domain/services/{stem}.py", "domain rule / factory (builder, handler chain)"))
    elif stem.endswith("_vo") or folder == "vos":
        out.append((f"domain/vos/{stem}.py", "value object"))
    elif stem.endswith(("_constants", "_const")) or folder == "constants":
        out.append((f"domain/constants/{name}_constants.py", "domain constants"))

    for cls, _ in models:
        if cls in exceptions:
            continue
        if REQUEST_NAME.search(cls):
            out.append((f"adapter/inbound/api/v1/schema/{name}_schema.py", f"{cls}: request shape"))
        elif RESPONSE_NAME.search(cls):
            out.append((f"use_cases/dtos/{name}_dto.py", f"{cls}: response shape"))
        else:
            out.append((f"domain/entities/{name}_entity.py", f"{cls}: domain model (or a DTO if it is only returned)"))

    if stem.endswith("_service") or folder in ("service", "services"):
        if WEB & libs:
            out.append(("(review)", "web framework inside a service: move HTTP concerns to the router"))
        if (NETWORK | DATABASE) & libs:
            out.append(("(review)", "external I/O service: if it also runs a business flow, split that part into an interactor"))
        else:
            out.append((f"use_cases/interactors/{name}_interactor.py", "flow: implements use_cases/ports/input/*_use_case.py"))
            if not info.reads_files:
                out.append((f"domain/services/{stem}.py", "pure calculation without I/O"))

    if not out:
        out.append(("(review)", "no rule matched"))
    # one line per destination, reasons joined, order kept
    merged: dict[str, list[str]] = {}
    for destination, reason in out:
        reasons = merged.setdefault(destination, [])
        if reason not in reasons:
            reasons.append(reason)
    return [(destination, "; ".join(reasons)) for destination, reasons in merged.items()]


def references(root: Path, target: Path) -> list[str]:
    """Files outside the target that import the target package (to update after moving)."""
    dotted = ".".join(target.relative_to(root).parts)
    hits = []
    for file in root.rglob("*.py"):
        if SKIPPED_DIRS.intersection(file.parts) or file.is_relative_to(target):
            continue
        text = file.read_text(encoding="utf-8", errors="ignore")
        if dotted in text or f"{'.'.join(target.relative_to(root).parts[1:])}." in text:
            hits.append(file.relative_to(root).as_posix())
    return sorted(hits)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--target", required=True, help="Project-relative domain folder, e.g. backend/spokes/agent")
    parser.add_argument("--root", type=Path, default=Path.cwd(), help="Project root (default: current folder)")
    args = parser.parse_args()
    root = args.root.resolve()
    target = (root / args.target).resolve()
    if not target.is_dir() or not target.is_relative_to(root):
        print(f"ERROR: target folder not found inside the project: {args.target}", file=sys.stderr)
        return 2

    name = target.name
    legacy, clean, unparsable = [], [], []
    for file in sorted(target.rglob("*.py")):
        if SKIPPED_DIRS.intersection(file.parts) or file.name == "__init__.py":
            continue
        rel = file.relative_to(target)
        if rel.parts[0] in CLEAN_TOP and len(rel.parts) > 1:
            clean.append(rel)
            continue
        try:
            legacy.append(inspect(file))
        except SyntaxError as error:
            unparsable.append(f"{rel.as_posix()} (line {error.lineno}: {error.msg})")

    print(f"# Refactor plan: {target.relative_to(root).as_posix()}  (domain name: {name})\n")
    print(f"Already in the clean layout: {len(clean)} file(s). Legacy files to move: {len(legacy)}.\n")
    for info in legacy:
        rel = info.path.relative_to(target).as_posix()
        classes = ", ".join(c for c, _ in info.classes) or "-"
        functions = ", ".join(info.functions) or "-"
        libs = ", ".join(sorted(info.libraries & (NETWORK | DATABASE | FILES | WEB | {"pandas", "dotenv"}))) or "-"
        print(f"## {rel}")
        print(f"- classes: {classes}")
        print(f"- functions: {functions}")
        print(f"- I/O / framework imports: {libs}{'  (reads/writes files)' if info.reads_files else ''}")
        if info.has_main_guard:
            print("- has `if __name__ == \"__main__\"`: after moving, run it with `python -m <package.module>`")
        for destination, reason in suggest(info, name):
            print(f"  -> {destination}  — {reason}")
        print()
    for item in unparsable:
        print(f"## {item}\n  -> (review) could not parse\n")

    refs = references(root, target)
    print("## Imports to update outside the domain")
    print("\n".join(f"- {ref}" for ref in refs) if refs else "- none found")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
