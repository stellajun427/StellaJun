export type Scale = "명목" | "서열" | "등간" | "비율";
export type PclassScale = "서열" | "명목";
export type AgeMethod = "유지" | "중앙값 대체" | "평균값 대체" | "결측 행 제외" | "이상치 행 제외";

export type FeatureStat = {
  key: string;
  dtype: string;
  missing: number;
  missing_rate: number;
  outliers: { count: number; lower: number; upper: number } | null;
};

export type PreprocessResult = {
  before_count: number;
  after_count: number;
  selected_count: number;
  excluded_count: number;
  filled_count: number;
  columns: string[];
  scales: { column: string; scale: Scale }[];
  rows: { values: Record<string, string | null>; changed: string[] }[];
};

export const LABEL_COLUMN = "Survived";

export const COLUMNS: { key: string; label: string; scale: Scale }[] = [
  { key: "PassengerId", label: "승객 번호", scale: "명목" },
  { key: "Survived", label: "생존 여부", scale: "명목" },
  { key: "Pclass", label: "객실 등급", scale: "서열" },
  { key: "Name", label: "이름", scale: "명목" },
  { key: "Sex", label: "성별", scale: "명목" },
  { key: "Age", label: "나이", scale: "비율" },
  { key: "SibSp", label: "형제자매·배우자 수", scale: "비율" },
  { key: "Parch", label: "부모·자녀 수", scale: "비율" },
  { key: "Ticket", label: "승차권 번호", scale: "명목" },
  { key: "Fare", label: "운임", scale: "비율" },
  { key: "Cabin", label: "객실 번호", scale: "명목" },
  { key: "Embarked", label: "승선항", scale: "명목" },
];

export const RECOMMENDED_EXCLUDED = ["PassengerId", "Name", "Ticket", "Cabin"];

export const AGE_METHODS: AgeMethod[] = ["유지", "중앙값 대체", "평균값 대체", "결측 행 제외", "이상치 행 제외"];

export const DERIVED_FEATURES: {
  key: string; label: string; dtype: string; scale: Scale; method: string | string[];
}[] = [
  { key: "Title", label: "호칭", dtype: "문자열", scale: "명목", method: ["이름에서 추출", "희귀 호칭 묶기"] },
  { key: "AgeBand", label: "나이대", dtype: "문자열", scale: "서열", method: ["등간격 5구간", "생애 주기 구간"] },
  { key: "FareBand", label: "운임 밴드", dtype: "문자열", scale: "서열", method: ["사분위 4구간", "등간격 4구간"] },
  { key: "FamilySize", label: "가족 수", dtype: "정수", scale: "비율", method: "가족 수 합산" },
  { key: "IsAlone", label: "단독 탑승 여부", dtype: "정수", scale: "명목", method: "단독 탑승 구분" },
  { key: "Deck", label: "갑판", dtype: "문자열", scale: "명목", method: "객실 첫 문자 추출" },
  { key: "TicketGroupSize", label: "동일 승차권 인원수", dtype: "정수", scale: "비율", method: "승차권별 집계" },
  { key: "FarePerPerson", label: "1인당 추정 운임", dtype: "실수", scale: "비율", method: "인원별 운임 배분" },
];

export function columnLabel(key: string) {
  const column = COLUMNS.find(item => item.key === key);
  return column ? `${column.label}(${key})` : key;
}

export function scaleKind(scale: Scale) {
  return scale === "명목" || scale === "서열" ? "범주형" : "수치형";
}

export const selectClass =
  "h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50";
