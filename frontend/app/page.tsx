import { Search } from "lucide-react";
import { AuthenticatedChat } from "../components/AuthenticatedChat";

export default function HomePage() {
  return (
    <main className="mx-auto w-[calc(100%-2rem)] max-w-[70rem] flex-1 pb-6 pl-20 md:w-[70%] md:pl-0">
      <div className="mx-auto my-8 flex h-16 items-center gap-2 rounded-2xl border border-current px-4 md:w-[69%]">
        <Search className="size-5 shrink-0" aria-hidden="true" />
        <input type="search" aria-label="검색" placeholder="search" disabled className="w-full min-w-0" />
      </div>
      <div
        aria-hidden="true"
        className="aspect-[9/1] min-h-16 border border-current"
        style={{
          backgroundImage: "linear-gradient(to top right, transparent calc(50% - .5px), currentColor 50%, transparent calc(50% + .5px)), linear-gradient(to bottom right, transparent calc(50% - .5px), currentColor 50%, transparent calc(50% + .5px))",
        }}
      />
      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,11fr)_minmax(0,4fr)]">
        <section aria-label="메인 콘텐츠" className="flex h-[48vh] min-h-64 flex-col border border-current px-3">
          <AuthenticatedChat />
        </section>
        <aside aria-labelledby="group-name" className="relative min-h-32 border border-current">
          <h2 id="group-name" className="absolute -top-3 left-4 bg-background px-1 text-sm">Group Name</h2>
        </aside>
      </div>
    </main>
  );
}
