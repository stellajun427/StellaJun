"""Watch backend/ and fill every new, empty .py file with the naming-convention template.

Rule: .claude/rules/naming_convention.md
    allocation_builder.py ->

    class AllocationBuilder:
        def __init__(self):
            pass

Skipped: *_controller.py, __init__.py, and files that already have content.
Run from the project root and stop with Ctrl+C:

    python scripts/watch_py_template.py
"""

import os
import time
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1] / "backend"
SKIP_DIRS = {"__pycache__", ".pytest_cache", ".venv", "venv", "node_modules", ".git"}
POLL_SECONDS = 0.5
TEMPLATE = """class {class_name}:
    def __init__(self):
        pass
"""


def find_py_files() -> set[Path]:
    files = set()
    for root, dirs, names in os.walk(BACKEND_DIR):
        dirs[:] = [name for name in dirs if name not in SKIP_DIRS]
        files.update(Path(root) / name for name in names if name.endswith(".py"))
    return files


def class_name_of(path: Path) -> str | None:
    """allocation_builder.py -> AllocationBuilder. None when the file is excluded or not a valid name."""
    if path.name == "__init__.py" or path.name.endswith("_controller.py"):
        return None
    class_name = "".join(part.capitalize() for part in path.stem.split("_") if part)
    return class_name if class_name.isidentifier() else None


def fill_template(path: Path) -> None:
    class_name = class_name_of(path)
    if class_name is None:
        return
    try:
        if path.stat().st_size != 0:
            return
        path.write_text(TEMPLATE.format(class_name=class_name), encoding="utf-8")
    except OSError as e:
        print(f"[skip] {path.relative_to(BACKEND_DIR.parent)}: {e}", flush=True)
        return
    print(f"[template] {path.relative_to(BACKEND_DIR.parent)} -> class {class_name}", flush=True)


def main() -> None:
    known = find_py_files()
    print(f"Watching {BACKEND_DIR} ({len(known)} existing .py files are left as they are). Ctrl+C to stop.", flush=True)
    try:
        while True:
            time.sleep(POLL_SECONDS)
            current = find_py_files()
            for path in sorted(current - known):
                fill_template(path)
            known = current
    except KeyboardInterrupt:
        print("Stopped.", flush=True)


if __name__ == "__main__":
    main()
