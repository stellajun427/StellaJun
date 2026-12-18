"use client";

import { type ReactNode, useSyncExternalStore } from "react";
import { AllocationSimulator } from "./AllocationSimulator";
import { SeoulCctvData } from "./SeoulCctvData";
import { SeoulToc, TOC_IDS } from "./SeoulToc";

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

export function SeoulCctvView({ staticSections }: { staticSections: Record<string, ReactNode> }) {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash.slice(1), () => "");
  const activeId: string = (TOC_IDS as readonly string[]).includes(hash) ? hash : TOC_IDS[0];

  return (
    <>
      <SeoulToc activeId={activeId} />
      {staticSections[activeId]}
      <SeoulCctvData activeId={activeId} />
      {activeId === "allocation" && (
        <section className="mt-10">
          <h2 className="flex items-baseline gap-3 text-xl font-bold">
            <span className="text-sm text-red-500">06</span>CCTV 배분 시뮬레이션
          </h2>
          <p className="mt-3 text-sm text-muted-foreground">
            슬라이더로 조건을 바꾸고 전송을 누르면, 백엔드가 값을 빌더로 요청 객체에 담아 배분안을 계산합니다.
          </p>
          <AllocationSimulator />
        </section>
      )}
    </>
  );
}
