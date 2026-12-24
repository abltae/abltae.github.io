import type { Metadata } from "next";
import { description } from "./description";
import { Game } from "./game";

export const metadata: Metadata = {
  title: "motornet",
  description,
};

const link =
  "hit-area underline decoration-white/30 underline-offset-4 transition-[text-decoration-color] duration-150 ease-out hover:decoration-white focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white";

function Source({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={link}>
      {children}
    </a>
  );
}

export default function MotornetPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-10 px-6 py-20 text-white/90 sm:py-28">
      <header className="flex flex-col gap-3">
        <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl">motornet</h1>
        <p className="text-lg text-white/70">{description}</p>
      </header>

      <Game />

      <footer className="border-t border-white/20 pt-4 text-sm text-white/60">
        <p>
          Real movements:{" "}
          <Source href="https://github.com/leahkf/mouseandtouchinput">Findlater and Zhang (2020)</Source> (
          <Source href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</Source>),{" "}
          <Source href="https://github.com/jgori-ouistiti/data_chi23">Gori and Bellut (2023)</Source> and Kuric et al.
          (2024). I resampled them, and moved and slightly turned them so both cursors reach the same
          targets.
        </p>
      </footer>
    </main>
  );
}
