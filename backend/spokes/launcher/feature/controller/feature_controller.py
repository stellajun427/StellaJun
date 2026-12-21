import ntpath
from pathlib import Path, PureWindowsPath
from shutil import copyfileobj

from fastapi import APIRouter, HTTPException, UploadFile

router = APIRouter(prefix="/feature")
data_dir = Path(__file__).resolve().parents[1] / "data"


@router.get("")
def feature():
    return{"message":"123"}


@router.post("/upload", status_code=201)
def upload_feature(file: UploadFile) -> dict[str, str | int]:
    filename = file.filename or ""
    path = PureWindowsPath(filename)
    if (
        path.name != filename
        or path.suffix.lower() not in {".csv", ".xls", ".xlsx"}
        or (ntpath.isreserved(filename) if hasattr(ntpath, "isreserved") else path.is_reserved())
        or any(char in '<>:"|?*' or ord(char) < 32 for char in filename)
    ):
        raise HTTPException(400, "올바른 CSV, XLS 또는 XLSX 파일 이름을 사용하세요.")
    if not file.size:
        raise HTTPException(400, "빈 파일은 업로드할 수 없습니다.")

    destination = data_dir / filename
    try:
        data_dir.mkdir(parents=True, exist_ok=True)
        output = destination.open("xb")
        try:
            with output:
                copyfileobj(file.file, output)
        except OSError:
            destination.unlink(missing_ok=True)
            raise
    except FileExistsError as exc:
        raise HTTPException(409, "같은 이름의 파일이 있습니다. 이름을 변경해 주세요.") from exc
    except OSError as exc:
        raise HTTPException(500, "파일을 저장하지 못했습니다.") from exc
    return {"filename": filename, "size": file.size}
