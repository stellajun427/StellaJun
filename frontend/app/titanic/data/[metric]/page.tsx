import { titanicDataPages } from "../routes";

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.values(titanicDataPages).map((metric) => ({ metric }));
}

const trainingColumns = [
  "PassengerId", "Survived", "Pclass", "Name", "Sex", "Age",
  "SibSp", "Parch", "Ticket", "Fare", "Cabin", "Embarked",
] as const;

export default async function TitanicMetricPage({ params }: { params: Promise<{ metric: string }> }) {
  const { metric } = await params;
  if (metric === "survival-rate") return null;
  const title = Object.keys(titanicDataPages).find((label) => titanicDataPages[label] === metric);
  if (!title) return null;

  const columns = metric === "test"
    ? trainingColumns.filter((column) => column !== "Survived")
    : trainingColumns;

  return (
    <main className="mx-auto w-[calc(100%-2rem)] max-w-[70rem] flex-1 pt-4 pb-6 pl-20 md:w-[70%] md:pl-0">
      <h1 className="mb-4 text-xl font-bold">{title}</h1>
      <div className="overflow-x-auto rounded-xl border border-border">
        <table aria-label={title} className="w-full text-left text-sm">
          <thead className="bg-muted">
            <tr>
              {columns.map((column) => (
                <th key={column} scope="col" className="px-4 py-3 font-medium">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody />
        </table>
      </div>
    </main>
  );
}
