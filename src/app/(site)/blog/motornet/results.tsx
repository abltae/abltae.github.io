import { useEffect, useRef, useState } from "react";
import { makeCard, resultText } from "./card";
import { Marks } from "./play";
import { Player, type Settings } from "./player";
import type { Guess } from "./record";
import { truth, type Round } from "./rounds";
import { RANKS, ROUNDS, tally, type Tally } from "./scoring";
import { Count, textLink } from "./ui";

const delay = (ms: number) => ({ "--delay": `${ms}ms` }) as React.CSSProperties;

function Figure({ label, order, children }: { label: string; order: number; children: React.ReactNode }) {
  return (
    <div className="rise flex flex-col-reverse gap-1" style={delay(120 + order * 60)}>
      <dt className="text-sm text-white/70">{label}</dt>
      <dd className="text-3xl leading-none font-semibold text-white sm:text-4xl">{children}</dd>
    </div>
  );
}

function Share({ result, answers, rounds }: { result: Tally; answers: boolean[]; rounds: Round[] }) {
  const [card, setCard] = useState<{ file: File; url: string } | null>(null);
  const [note, setNote] = useState("");
  const text = resultText(result, answers);

  // Drawn ahead of the click: browsers only open the share sheet right after one.
  useEffect(() => {
    let url = "";
    let gone = false;
    makeCard(result, answers, rounds).then(
      file => {
        if (gone) return;
        url = URL.createObjectURL(file);
        setCard({ file, url });
      },
      () => setNote("The card couldn't be drawn, but you can still copy your result."),
    );
    return () => {
      gone = true;
      URL.revokeObjectURL(url);
    };
    // The result of a finished game never changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const canShare = card !== null && !!navigator.canShare?.({ files: [card.file] });

  async function share() {
    if (!card) return;
    try {
      await navigator.share({ files: [card.file], text });
    } catch (error) {
      if ((error as Error).name !== "AbortError") setNote("Sharing didn't work. You can save the card instead.");
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setNote("Copied.");
    } catch {
      setNote("Your browser blocked copying. You can save the card instead.");
    }
  }

  return (
    <section aria-label="Your card" className="rise flex flex-col gap-5 sm:flex-row sm:items-end" style={delay(360)}>
      <div className="aspect-square w-full max-w-80 shrink-0 overflow-hidden rounded-[5px] border border-white/25 bg-black">
        {card && (
          // Made in the browser, so there is nothing for an image optimizer to do.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={card.url} alt={`Results card: ${text.split("\n").slice(0, 2).join(", ")}`} width={1080} height={1080} className="rise h-full w-full" />
        )}
      </div>
      <div className="flex flex-col gap-3">
        <h3 className="text-xl font-semibold text-white">share your result</h3>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          {canShare && (
            <button type="button" onClick={share} className={textLink}>
              share
            </button>
          )}
          <button type="button" onClick={copy} className={textLink}>
            copy result
          </button>
          {card && (
            <a href={card.url} download="motornet.png" className={textLink}>
              save card
            </a>
          )}
        </div>
        <p role="status" className="min-h-5 text-sm text-white/70">
          {note}
        </p>
      </div>
    </section>
  );
}

export function Results({ rounds, guesses, sent, onResend, again }: {
  rounds: Round[];
  guesses: Guess[];
  sent: "sending" | "sent" | "failed";
  onResend: () => void;
  again: React.ReactNode;
}) {
  const [open, setOpen] = useState<number | null>(null);
  const [settings, setSettings] = useState<Settings>({ speed: 1, paths: true, overlay: false });
  const heading = useRef<HTMLHeadingElement>(null);
  const openRound = useRef<HTMLLIElement>(null);
  const played = rounds.slice(0, guesses.length);
  const answers = guesses.map((g, i) => g.guess === truth(played[i].sources));
  const result = tally(answers);
  const next = RANKS[result.rank + 1];

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, []);

  useEffect(() => {
    if (open !== null) openRound.current?.scrollIntoView({ block: "nearest" });
  }, [open]);

  return (
    <div className="flex flex-col gap-12">
      <section aria-label="Results" className="flex flex-col gap-8">
        <div className="flex flex-col gap-4">
          <p className="font-mono text-xs tracking-[0.2em] text-white/60">
            {result.lives > 0 ? `all ${ROUNDS} rounds` : `out of lives in round ${result.rounds}`}
          </p>
          <h2 ref={heading} tabIndex={-1} className="rise text-5xl font-semibold tracking-tight text-white outline-none sm:text-6xl">
            {RANKS[result.rank].name}
          </h2>
          <Marks answers={answers} />
          <p className="text-white/70">
            {next
              ? `${(next.from - result.points).toLocaleString("en-US")} more points for ${next.name}.`
              : "The top rank. Nothing gets past you."}
          </p>
        </div>

        <dl className="grid grid-cols-3 gap-4">
          <Figure label="points" order={0}>
            <Count value={result.points} from={0} />
          </Figure>
          <Figure label="accuracy" order={1}>
            <Count value={result.accuracy} from={0} />%
          </Figure>
          <Figure label="longest streak" order={2}>
            <Count value={result.longest} from={0} />
          </Figure>
        </dl>

        {again}
      </section>

      <Share result={result} answers={answers} rounds={played} />

      <section aria-label="Your rounds" className="flex flex-col gap-4">
        <h3 className="text-xl font-semibold text-white">your rounds</h3>
        <ol className="border-t border-white/20">
          {played.map((round, i) => {
            const human = truth(round.sources).toUpperCase();
            return (
              <li key={round.id} ref={open === i ? openRound : undefined} className="flex scroll-mt-16 scroll-mb-6 flex-col gap-4 border-b border-white/20 py-3">
                <div className="grid grid-cols-[1.5rem_1.25rem_1fr_auto] items-baseline gap-x-2">
                  <span className="font-mono text-xs text-white/60">{i + 1}</span>
                  <span aria-hidden className={answers[i] ? "text-white" : "text-white/60"}>
                    {answers[i] ? "✓" : "✗"}
                  </span>
                  <p className="text-white">
                    {human} was human
                    <span className="text-white/60">{answers[i] ? ", you got it" : `, you said ${guesses[i].guess.toUpperCase()}`}</span>
                  </p>
                  <button
                    type="button"
                    aria-expanded={open === i}
                    aria-label={`${open === i ? "Close" : "Watch"} round ${i + 1}`}
                    onClick={() => setOpen(open === i ? null : i)}
                    className={`${textLink} text-sm`}
                  >
                    {open === i ? "close" : "watch"}
                  </button>
                </div>
                {open === i && <Player round={round} guess={guesses[i].guess} settings={settings} onSettings={setSettings} />}
              </li>
            );
          })}
        </ol>
        <p aria-live="polite" className="text-sm text-white/60">
          {sent === "sent" && "Your game is saved. Thanks for playing."}
          {sent === "failed" && (
            <>
              Your game couldn&apos;t be saved.{" "}
              <button type="button" onClick={onResend} className={textLink}>
                Try again
              </button>
            </>
          )}
        </p>
      </section>
    </div>
  );
}
