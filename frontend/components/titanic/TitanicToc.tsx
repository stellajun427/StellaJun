"use client";

import { List, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

export const TITANIC_SECTIONS = [
  { id: "titanic-01", number: "01", title: "데이터 탐색", group: "데이터 준비" },
  { id: "titanic-02", number: "02", title: "데이터 진단 및 전처리", group: "데이터 준비" },
  { id: "titanic-03", number: "03", title: "전처리 결과", group: "데이터 준비" },
  { id: "titanic-04", number: "04", title: "모델 학습", group: "모델 학습과 예측" },
  { id: "titanic-05", number: "05", title: "생존 예측", group: "모델 학습과 예측" },
] as const;

const GROUPS = ["데이터 준비", "모델 학습과 예측"] as const;

export function TitanicToc() {
  const [open, setOpen] = useState(true);
  const [active, setActive] = useState<string>(TITANIC_SECTIONS[0].id);

  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => {
        const visible = entries.filter(entry => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "0px 0px -60% 0px" },
    );
    TITANIC_SECTIONS.forEach(({ id }) => {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    });
    return () => observer.disconnect();
  }, []);

  return (
    <nav aria-label="타이타닉 목차" className="mt-4">
      <div className="flex justify-end">
        <Button type="button" variant="secondary" size="sm" className="rounded-xl" aria-expanded={open}
          aria-controls="titanic-toc" onClick={() => setOpen(value => !value)}>
          {open ? <X aria-hidden="true" /> : <List aria-hidden="true" />}
          {open ? "목차 닫기" : "목차 열기"}
        </Button>
      </div>
      {open && (
        <div id="titanic-toc" className="mt-3 grid gap-6 rounded-2xl border border-border p-6 md:grid-cols-2">
          {GROUPS.map(group => (
            <div key={group}>
              <p className="mb-2 text-sm font-bold">{group}</p>
              <ol className="flex flex-col gap-1">
                {TITANIC_SECTIONS.filter(section => section.group === group).map(({ id, number, title }) => (
                  <li key={id}>
                    <a href={`#${id}`} aria-current={active === id ? "location" : undefined}
                      className={`flex gap-3 rounded-xl px-2 py-2.5 text-sm transition-colors hover:bg-muted ${
                        active === id ? "bg-muted font-bold text-foreground" : "text-muted-foreground"}`}>
                      <span className="tabular-nums">{number}</span>{title}
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      )}
    </nav>
  );
}

export function SectionHeading({ id }: { id: (typeof TITANIC_SECTIONS)[number]["id"] }) {
  const section = TITANIC_SECTIONS.find(item => item.id === id);
  if (!section) return null;
  return <h2 className="text-xl font-bold tracking-tight">{section.number} {section.title}</h2>;
}
