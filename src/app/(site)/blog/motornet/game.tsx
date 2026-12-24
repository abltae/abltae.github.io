"use client";

import { useEffect, useRef, useState } from "react";
import { Play } from "./play";
import { finishedGame, sendGame, sendWaiting, type Guess } from "./record";
import { Results } from "./results";
import { deal, type Round } from "./rounds";
import { LIVES, MAX_MULTIPLIER, ROUNDS } from "./scoring";
import { CURSORS } from "./stage";
import { Arrow, primary } from "./ui";

type Finished = { guesses: Guess[]; game: ReturnType<typeof finishedGame> };

export function Game() {
  const [rounds, setRounds] = useState<Round[] | null>(null);
  const [finished, setFinished] = useState<Finished | null>(null);
  const [screen, setScreen] = useState<"intro" | "play" | "results">("intro");
  const [status, setStatus] = useState<"ready" | "loading" | "failed">("ready");
  const [sent, setSent] = useState<"sending" | "sent" | "failed">("sending");
  const startedAt = useRef(0);

  useEffect(() => {
    sendWaiting();
  }, []);

  async function start() {
    setStatus("loading");
    try {
      const dealt = await deal();
      startedAt.current = performance.now();
      setFinished(null);
      setRounds(dealt);
      setScreen("play");
      setStatus("ready");
    } catch {
      setStatus("failed");
    }
  }

  async function send(game: Finished["game"]) {
    setSent("sending");
    setSent((await sendGame(game)) ? "sent" : "failed");
  }

  function finish(guesses: Guess[]) {
    const game = finishedGame(guesses, Math.round((performance.now() - startedAt.current) / 1000));
    setFinished({ guesses, game });
    send(game);
  }

  const startButton = (
    <div className="flex flex-wrap items-center gap-4">
      <button type="button" disabled={status === "loading"} onClick={start} className={`${primary} min-w-32`}>
        {status === "loading" ? "loading" : screen === "intro" ? "play" : "play again"}
      </button>
      <p role="status" className="text-sm text-white/70">
        {status === "failed" && "The rounds didn't load. Check your connection and try again."}
      </p>
    </div>
  );

  if (screen === "results" && rounds && finished) {
    return <Results rounds={rounds} guesses={finished.guesses} sent={sent} onResend={() => send(finished.game)} again={startButton} />;
  }

  if (screen === "play" && rounds) return <Play rounds={rounds} onOver={finish} onDone={() => setScreen("results")} />;

  return (
    <section className="flex flex-col gap-6">
      <svg aria-hidden viewBox="-1 -1 38 22" className="h-10 w-auto self-start">
        {CURSORS.map(({ name, color }, i) => (
          <Arrow key={name} fill={color} transform={`translate(${i * 22} 0)`} />
        ))}
      </svg>
      <div className="flex flex-col gap-3">
        <h2 className="text-3xl font-semibold tracking-tight text-white">spot the human</h2>
        <p>Two cursors head for the same targets. One was moved by a person, the other by AI. Pick the person.</p>
        <p className="text-white/70">
          {ROUNDS} rounds, {LIVES} lives. Right answers in a row are worth up to ×{MAX_MULTIPLIER}.
        </p>
      </div>
      {startButton}
    </section>
  );
}
