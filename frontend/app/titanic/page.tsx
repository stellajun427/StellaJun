import Image from "next/image";
import { TitanicSection } from "../../TitanicSection";
import titanicHero from "../../assets/titanic-hero.jpg";

export default function TitanicPage() {
  return (
    <main className="mx-auto w-[calc(100%-2rem)] max-w-[70rem] flex-1 pt-4 pb-6 pl-20 md:w-[70%] md:pl-0">
      <section aria-label="타이타닉 히어로" className="overflow-hidden rounded-2xl border border-current">
        <Image
          src={titanicHero}
          alt="RMS 타이타닉"
          sizes="(max-width: 767px) 100vw, 70vw"
          className="block h-auto max-h-[70vh] w-full object-cover object-center"
        />
      </section>
      <TitanicSection />
    </main>
  );
}
