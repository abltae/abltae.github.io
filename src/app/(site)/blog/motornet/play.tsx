import { useEffect, useRef, useState } from "react";
import { Player, type Settings } from "./player";
import type { Guess } from "./record";
import { truth, type Answer, type Round } from "./rounds";
import { multiplier, ROUNDS, tally, worth } from "./scoring";
import { CURSORS, WIDE } from "./stage";
import { Count, focusRing, Lives, primary } from "./ui";

type Used = { since: number; plays: number; speeds: Set<number>; paths: boolean; overlay: boolean };
const unused = (): Used => ({ since: 0, plays: 0, speeds: new Set(), paths: false, overlay: false });

/** One mark per round: solid for right, hollow for wrong, faint for still to come. */
export function Marks({ answers, current }: { answers: boolean[]; current?: number }) {
  return (
    <span aria-hidden className="grid auto-cols-fr grid-flow-col gap-1.5">
      {Array.from({ length: ROUNDS }, (_, i) => (
        <span
          key={i}
          className={`h-1.5 rounded-full border transition-colors duration-300 ease-out ${
            answers[i] ? "border-white bg-white" : answers[i] === false ? "border-white/60 bg-black" : `border-transparent ${i === current ? "bg-white/45" : "bg-white/15"}`
          }`}
        />
      ))}
    </span>
  );
}

export function Play({ rounds, onOver, onDone }: {
  rounds: Round[];
  onOver: (guesses: Guess[]) => void; // the last answer is in
  onDone: () => void; // and the player has seen how it went
}) {
  const [index, setIndex] = useState(0);
  const [guesses, setGuesses] = useState<Guess[]>([]);
  const [started, setStarted] = useState(false);
  const [settings, setSettings] = useState<Settings>({ speed: 1, paths: false, overlay: false });
  const used = useRef(unused());
  const answeredAt = useRef(0);
  const section = useRef<HTMLElement>(null);
  const firstAnswer = useRef<HTMLButtonElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);

  const round = rounds[index];
  const guess = guesses.at(index);
  const answers = guesses.map((g, i) => g.guess === truth(rounds[i].sources));
  const now = tally(answers);
  const before = tally(answers.slice(0, index));

  useEffect(() => {
    firstAnswer.current?.focus({ preventScroll: true });
    section.current?.scrollIntoView({ block: "nearest" });
  }, [index]);

  useEffect(() => {
    if (guess) nextButton.current?.focus({ preventScroll: true });
  }, [guess]);

  function note({ speed, paths, overlay }: Settings) {
    used.current.speeds.add(speed);
    used.current.paths ||= paths;
    used.current.overlay ||= overlay;
  }

  function answer(choice: Answer, at: number) {
    if (guess || !started) return;
    const { since, plays, ...how } = used.current;
    const all = [
      ...guesses,
      {
        round: round.id,
        a: round.sources[0],
        b: round.sources[1],
        guess: choice,
        seconds: Math.round((at - since) / 100) / 10,
        plays,
        ...how,
        speeds: [...how.speeds],
      },
    ];
    answeredAt.current = at;
    setGuesses(all);
    if (tally(all.map((g, i) => g.guess === truth(rounds[i].sources))).over) onOver(all);
  }

  function next(at: number) {
    // The button appears where the answers were, so a double tap must not press it.
    if (at - answeredAt.current < 400) return;
    if (now.over) return onDone();
    used.current = unused();
    setStarted(false);
    setIndex(index + 1);
  }

  const human = truth(round.sources).toUpperCase();
  const correct = answers.at(index);
  const lives = `${now.lives} ${now.lives === 1 ? "life" : "lives"} left`;
  const message = !guess
    ? "Which one is the human?"
    : correct
      ? now.streak > 1
        ? `Correct. ${now.streak} in a row.`
        : "Correct."
      : `Not quite, it was ${human}.`;
  const detail = !guess
    ? `${before.streak ? `×${multiplier(before.streak)} · ` : ""}worth ${worth(before.streak)}`
    : correct
      ? `+${now.points - before.points}`
      : now.lives
        ? lives
        : "out of lives";

  return (
    <section ref={section} aria-label={`Round ${index + 1} of ${rounds.length}`} className="flex scroll-mt-20 scroll-mb-6 flex-col gap-4">
      <div className={`flex flex-col gap-4 ${WIDE}`}>
        <div className="flex items-end justify-between gap-4">
          <p className="text-3xl leading-none font-semibold text-white">
            <Count value={now.points} />
            <span className="ml-2 text-sm font-normal text-white/60">points</span>
          </p>
          <Lives left={now.lives} />
        </div>
        <Marks answers={answers} current={index} />
        <div key={`${index}${guess ? "answered" : ""}`} className="rise flex min-h-7 items-baseline justify-between gap-4">
          <h2 className="text-xl font-semibold text-white">{message}</h2>
          <p className={`shrink-0 font-mono text-sm ${guess ? "text-white" : "text-white/60"}`}>{detail}</p>
        </div>
        <p aria-live="polite" className="sr-only">
          {guess && `${message} ${correct ? `${detail} points` : detail}.`}
        </p>
      </div>

      <Player
        key={round.id}
        round={round}
        guess={guess?.guess}
        settings={settings}
        onSettings={changed => {
          if (used.current.plays) note(changed);
          setSettings(changed);
        }}
        onPlay={at => {
          if (!used.current.plays) used.current.since = at;
          used.current.plays += 1;
          note(settings);
          setStarted(true);
        }}
      >
        {guess ? (
          <button ref={nextButton} type="button" onClick={event => next(event.timeStamp)} className={`rise ${primary} min-h-13 w-full`}>
            {now.over ? "see results" : "next round"}
          </button>
        ) : (
          <div role="group" aria-label="Which one is the human?" className="grid grid-cols-2 gap-3">
            {CURSORS.map(({ value, name, color }, i) => (
              <button
                key={value}
                ref={i ? undefined : firstAnswer}
                type="button"
                aria-disabled={!started}
                onClick={event => answer(value, event.timeStamp)}
                className={`flex min-h-13 cursor-pointer items-center justify-center gap-2.5 rounded-[5px] border border-white/40 bg-black/60 font-semibold text-white transition-colors duration-150 ease-out hover:border-white active:bg-white active:text-black aria-disabled:cursor-default aria-disabled:border-white/20 aria-disabled:text-white/60 ${focusRing}`}
              >
                <span aria-hidden className="h-2 w-2 rounded-full ring-1 ring-black" style={{ background: color }} />
                {name}
              </button>
            ))}
          </div>
        )}
      </Player>
    </section>
  );
}
