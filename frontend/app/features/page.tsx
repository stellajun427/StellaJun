import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FileUpload } from "./FileUpload";

export default function FeaturesPage() {
  return (
    <main className="mx-auto w-[calc(100%-2rem)] max-w-[70rem] flex-1 py-10 md:w-[70%]">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-2xl font-bold tracking-tight">피처 작업</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          분석할 데이터를 CSV, XLS 또는 XLSX 파일로 준비하세요. 첫 행에는 각 피처의 이름을 입력하세요.
        </p>
        <Card className="mt-6 rounded-2xl">
          <CardContent>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">데이터 파일 업로드</h2>
              <Button asChild variant="outline" size="sm">
                <a href="/features-template.csv" download>
                  <Download aria-hidden="true" /> CSV 템플릿 다운로드
                </a>
              </Button>
            </div>
            <FileUpload />
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
