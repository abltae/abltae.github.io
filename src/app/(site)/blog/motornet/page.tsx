import type { Metadata } from "next";
import { description } from "./description";
import { Game } from "./game";

export const metadata: Metadata = {
  title: "motornet",
  description,
};

export default function MotornetPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-10 px-6 py-20 text-white/90 sm:py-28">
      <header className="flex flex-col gap-3">
        <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl">motornet</h1>
        <p className="text-lg text-white/70">{description}</p>
      </header>

      <Game />
    </main>
  );
}
