"use client";

import { useRef, useState } from "react";
import { CloudUpload, FileSpreadsheet, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "@/api";

export function FileUpload() {
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saved, setSaved] = useState("");

  async function upload() {
    if (!file || uploading) return;
    setUploading(true);
    setError("");
    const body = new FormData();
    body.append("file", file);
    try {
      const localUrl = process.env.NODE_ENV === "development" &&
        ["localhost", "127.0.0.1"].includes(window.location.hostname)
        ? `http://${window.location.hostname}:8080` : undefined;
      const result = await api<{ filename: string; size: number }>("/feature/upload", body, localUrl);
      if (result?.filename !== file.name || result.size !== file.size) {
        throw new Error("저장 결과를 확인할 수 없습니다.");
      }
      setSaved(result.filename);
      setFile(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "파일 업로드에 실패했습니다.");
    } finally {
      setUploading(false);
    }
  }

  function selectFile(files: FileList) {
    if (uploading) return;
    setSaved("");
    setFile(null);
    const candidate = files[0];
    if (files.length !== 1 || !/\.(csv|xlsx?)$/i.test(candidate.name)) {
      setError("CSV, XLS 또는 XLSX 파일 한 개만 선택하세요.");
      return;
    }
    if (!candidate.size) {
      setError("파일이 비어 있습니다. 데이터가 있는 파일을 선택하세요.");
      return;
    }
    setError("");
    setFile(candidate);
  }

  return (
    <>
      <input
        ref={input}
        hidden
        type="file"
        accept=".csv,.xls,.xlsx"
        aria-label="CSV, XLS 또는 XLSX 데이터 파일"
        onChange={event => {
          const field = event.currentTarget;
          if (field.files?.length) selectFile(field.files);
          field.value = "";
        }}
      />
      <div
        className={`flex flex-col items-center rounded-xl border-2 border-dashed px-4 py-12 text-center transition-colors ${
          dragging ? "border-blue-500 bg-blue-500/10" : "border-border bg-muted/30"
        }`}
        onDragOver={event => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={event => {
          if (!(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget))) {
            setDragging(false);
          }
        }}
        onDrop={event => {
          event.preventDefault();
          setDragging(false);
          selectFile(event.dataTransfer.files);
        }}
      >
        <span className="grid size-14 place-items-center rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
          <CloudUpload className="size-7" aria-hidden="true" />
        </span>
        <p className="mt-4 font-medium">CSV, XLS 또는 XLSX 파일을 여기에 끌어다 놓으세요</p>
        <Button type="button" disabled={uploading} className="mt-5 cursor-pointer" onClick={() => input.current?.click()}>
          {file ? "다른 파일 선택" : "파일 선택"}
        </Button>
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
      <div aria-live="polite">
        {saved && <p className="mt-4 break-all text-sm text-emerald-700 dark:text-emerald-400">{saved} 저장 완료</p>}
        {file && (
          <div className="mt-4 flex items-center gap-3 rounded-xl border p-3">
            <FileSpreadsheet className="size-6 shrink-0 text-emerald-600" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="break-all text-sm font-medium">{file.name}</p>
              <p className="text-xs text-muted-foreground">{file.size.toLocaleString("ko-KR")} 바이트</p>
            </div>
            <Button type="button" disabled={uploading} onClick={upload}>
              {uploading ? "업로드 중…" : "업로드"}
            </Button>
            <Button type="button" disabled={uploading} variant="ghost" size="icon" aria-label="파일 선택 취소"
              onClick={() => {
                setFile(null);
                setError("");
              }}>
              <X aria-hidden="true" />
            </Button>
          </div>
        )}
      </div>
      <p className="mt-4 text-xs text-muted-foreground">
        업로드하면 서버에 원래 파일명으로 저장됩니다. 같은 이름의 파일은 덮어쓰지 않습니다.
      </p>
    </>
  );
}
