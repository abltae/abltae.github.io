"use client";

import { useEffect, useRef, useState } from "react";
import { finishedGame, sendGame, sendWaiting, type Guess } from "./record";
import { deal, ROUNDS, truth, type Answer, type Round, type Source } from "./rounds";
import { CURSORS, Stage } from "./stage";

const answers: { value: Answer; label: string; color?: string }[] = [
  { value: "a", label: "A", color: CURSORS[0].color },
  { value: "b", label: "B", color: CURSORS[1].color },
  { value: "both", label: "both" },
  { value: "neither", label: "neither" },
];
const labelOf = (answer: Answer) => answers.find(({ value }) => value === answer)?.label;

const sourceNames: Record<Source, string> = {
  real: "real person",
  new: "new version, no limits",
  v7: "v7 + critics, no limits",
};

const speeds = [
  { value: 0.25, label: "¼×", name: "Quarter speed" },
  { value: 0.5, label: "½×", name: "Half speed" },
  { value: 1, label: "1×", name: "Normal speed" },
  { value: 2, label: "2×", name: "Double speed" },
];

type Settings = { speed: number; paths: boolean; overlay: boolean };

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white";
const primary = `min-h-11 rounded-[5px] bg-white px-5 font-semibold text-black transition-opacity duration-150 ease-out [text-shadow:none] hover:opacity-85 active:opacity-70 disabled:cursor-not-allowed disabled:bg-[#737373] disabled:opacity-100 ${focusRing}`;
const textLink = `hit-area cursor-pointer text-white underline decoration-white/30 underline-offset-4 transition-[text-decoration-color] duration-150 ease-out hover:decoration-white focus-visible:rounded-sm active:text-white/70 ${focusRing}`;

// A switch in the style of the site's tabs: white and underlined when on.
function Toggle({ on, onClick, label, name }: { on: boolean; onClick: () => void; label: string; name?: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={name}
      data-state={on ? "active" : "idle"}
      onClick={onClick}
      className={`group min-h-11 cursor-pointer px-2 outline-none transition-colors duration-150 ease-out ${on ? "text-white" : "text-white/60 hover:text-white"}`}
    >
      <span className="nav-tab-label rounded-sm group-focus-visible:outline-2 group-focus-visible:outline-offset-[6px] group-focus-visible:outline-white">
        {label}
      </span>
    </button>
  );
}

// There is no pause: a round plays through and can then be replayed, so nobody
// can step through it frame by frame.
function Player({ round, names, settings, onSettings, onPlay }: {
  round: Round;
  names?: [string, string];
  settings: Settings;
  onSettings: (settings: Settings) => void;
  onPlay?: () => void;
}) {
  const [run, setRun] = useState(0);
  const [playing, setPlaying] = useState(false);
  const playButton = useRef<HTMLButtonElement>(null);

  // A new round starts at its play button, with as much of the round in view as
  // fits: the whole section in a game, the row in the results.
  useEffect(() => {
    playButton.current?.focus({ preventScroll: true });
    playButton.current?.closest("li, section")?.scrollIntoView({ block: "nearest" });
  }, []);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm">
        <button
          ref={playButton}
          type="button"
          // Not `disabled`: that would drop the keyboard focus in the middle of a round.
          aria-disabled={playing}
          onClick={() => {
            if (playing) return;
            setRun(run + 1);
            setPlaying(true);
            onPlay?.();
          }}
          className={`${primary} w-24 px-0 aria-disabled:cursor-default aria-disabled:bg-[#737373] aria-disabled:opacity-100`}
        >
          {playing ? "playing" : run ? "replay" : "play"}
        </button>
        <div role="group" aria-label="Speed" className="-mx-2 flex">
          {speeds.map(({ value, label, name }) => (
            <Toggle key={value} on={settings.speed === value} label={label} name={name} onClick={() => onSettings({ ...settings, speed: value })} />
          ))}
        </div>
        <div className="-mx-2 flex">
          <Toggle on={settings.paths} label="paths" name="Show paths" onClick={() => onSettings({ ...settings, paths: !settings.paths })} />
          <Toggle on={settings.overlay} label="overlay" name="Overlay the cursors" onClick={() => onSettings({ ...settings, overlay: !settings.overlay })} />
        </div>
      </div>
      <Stage round={round} names={names} run={run} {...settings} onEnd={() => setPlaying(false)} />
    </div>
  );
}

type Used = { since: number; plays: number; speeds: Set<number>; paths: boolean; overlay: boolean };
const unused = (): Used => ({ since: 0, plays: 0, speeds: new Set(), paths: false, overlay: false });

function Play({ rounds, settings, onSettings, onFinish }: {
  rounds: Round[];
  settings: Settings;
  onSettings: (settings: Settings) => void;
  onFinish: (guesses: Guess[]) => void;
}) {
  const [guesses, setGuesses] = useState<Guess[]>([]);
  const [choice, setChoice] = useState<Answer | null>(null);
  const [watched, setWatched] = useState(false);
  const used = useRef(unused());
  const round = rounds[guesses.length];

  function note({ speed, paths, overlay }: Settings) {
    used.current.speeds.add(speed);
    used.current.paths ||= paths;
    used.current.overlay ||= overlay;
  }

  function next() {
    if (!choice) return;
    const { since, plays, ...how } = used.current;
    const guess: Guess = {
      round: round.id,
      a: round.sources[0],
      b: round.sources[1],
      guess: choice,
      seconds: Math.round((performance.now() - since) / 100) / 10,
      plays,
      ...how,
      speeds: [...how.speeds],
    };
    const all = [...guesses, guess];
    if (all.length === rounds.length) return onFinish(all);
    used.current = unused();
    setGuesses(all);
    setChoice(null);
    setWatched(false);
  }

  return (
    <section
      aria-label={`Round ${guesses.length + 1} of ${rounds.length}`}
      className="flex scroll-mt-20 scroll-mb-6 flex-col gap-4 sm:gap-5"
    >
      <div className="flex items-center justify-between font-mono text-xs tracking-[0.2em] text-white/60">
        <p aria-live="polite">
          <span className="sr-only">Round </span>
          {guesses.length + 1} / {rounds.length}
        </p>
        <span aria-hidden className="flex gap-1.5">
          {rounds.map((r, i) => (
            <span key={r.id} className={`h-2 w-2 rounded-full border border-white/60 ${i < guesses.length ? "bg-white" : "bg-black"}`} />
          ))}
        </span>
      </div>

      <Player
        key={round.id}
        round={round}
        settings={settings}
        onSettings={changed => {
          if (used.current.plays) note(changed);
          onSettings(changed);
        }}
        onPlay={() => {
          if (!used.current.plays) used.current.since = performance.now();
          used.current.plays += 1;
          note(settings);
          setWatched(true);
        }}
      />

      <div className="flex flex-col gap-4">
        <h2 id="question" className="text-xl font-semibold text-white">
          Which one is a real person?
        </h2>
        <div role="group" aria-labelledby="question" className="grid grid-cols-4 gap-2 sm:gap-3">
          {answers.map(({ value, label, color }) => (
            <button
              key={value}
              type="button"
              disabled={!watched}
              aria-pressed={choice === value}
              onClick={() => setChoice(value)}
              className={`flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-[5px] border px-2 transition-colors duration-150 ease-out disabled:cursor-not-allowed disabled:opacity-40 ${focusRing} ${
                choice === value
                  ? "border-white bg-white font-semibold text-black [text-shadow:none]"
                  : "border-white/40 bg-black/60 text-white enabled:hover:border-white enabled:active:bg-white/15"
              }`}
            >
              {color && <span aria-hidden className="h-2 w-2 rounded-full ring-1 ring-black" style={{ background: color }} />}
              {label}
            </button>
          ))}
        </div>
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm text-white/60">{!watched && "Press play first."}</p>
          <button type="button" disabled={!choice} onClick={next} className={`${primary} shrink-0`}>
            {guesses.length + 1 === rounds.length ? "see results" : "next"}
          </button>
        </div>
      </div>
    </section>
  );
}

function Results({ rounds, guesses, sent, onResend, settings, onSettings, again }: {
  rounds: Round[];
  guesses: Guess[];
  sent: "sending" | "sent" | "failed";
  onResend: () => void;
  settings: Settings;
  onSettings: (settings: Settings) => void;
  again: React.ReactNode;
}) {
  const [open, setOpen] = useState<number | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const right = guesses.filter((g, i) => g.guess === truth(rounds[i].sources)).length;

  useEffect(() => heading.current?.focus(), []);

  return (
    <section aria-label="Results" className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <h2 ref={heading} tabIndex={-1} className="scroll-mt-28 text-4xl font-semibold tracking-tight text-white outline-none">
          {right} / {rounds.length}
          <span className="sr-only"> right</span>
        </h2>
        <p>Random guessing gets 2 or 3. Here is every round with the right answer, and you can watch any of them again.</p>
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
      </div>

      <ol className="border-t border-white/20">
        {rounds.map((round, i) => {
          const answer = truth(round.sources);
          const correct = guesses[i].guess === answer;
          const names: [string, string] = [sourceNames[round.sources[0]], sourceNames[round.sources[1]]];
          return (
            <li key={round.id} className="flex scroll-mt-16 scroll-mb-6 flex-col gap-5 border-b border-white/20 py-4">
              <div className="grid grid-cols-[1.5rem_1.25rem_1fr_auto] items-baseline gap-x-2">
                <span className="font-mono text-xs text-white/60">{i + 1}</span>
                <span aria-hidden className={correct ? "text-white" : "text-white/60"}>
                  {correct ? "✓" : "✗"}
                </span>
                <div className="flex flex-col gap-1">
                  <p className="text-white">
                    <span className="font-semibold">
                      {labelOf(answer)} {answer === "both" ? "were" : "was"} real
                    </span>
                    <span className="text-white/60">{correct ? " · you got it" : ` · you said ${labelOf(guesses[i].guess)}`}</span>
                  </p>
                  <p className="text-sm text-white/70">
                    A: {names[0]}
                    <br />
                    B: {names[1]}
                  </p>
                </div>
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
              {open === i && <Player round={round} names={names} settings={settings} onSettings={onSettings} />}
            </li>
          );
        })}
      </ol>

      <p className="text-sm text-white/70">
        Both models draw 63 possible paths for every move and keep one that looks human. The new version also has its own
        style for each set of recordings it learned from.
      </p>
      <div>{again}</div>
    </section>
  );
}

type Finished = { guesses: Guess[]; game: ReturnType<typeof finishedGame> };

export function Game() {
  const [rounds, setRounds] = useState<Round[] | null>(null);
  const [finished, setFinished] = useState<Finished | null>(null);
  const [status, setStatus] = useState<"ready" | "loading" | "failed">("ready");
  const [sent, setSent] = useState<"sending" | "sent" | "failed">("sending");
  const [settings, setSettings] = useState<Settings>({ speed: 1, paths: false, overlay: false });
  const startedAt = useRef(0);

  useEffect(() => {
    sendWaiting();
  }, []);

  async function start() {
    setStatus("loading");
    try {
      const dealt = await deal();
      startedAt.current = performance.now();
      setSettings({ speed: 1, paths: false, overlay: false });
      setFinished(null);
      setRounds(dealt);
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
    setSettings({ speed: 1, paths: true, overlay: false });
    setFinished({ guesses, game });
    send(game);
  }

  const startButton = (
    <div className="flex flex-wrap items-center gap-4">
      <button type="button" disabled={status === "loading"} onClick={start} className={primary}>
        {status === "loading" ? "loading" : finished ? "play again" : "start"}
      </button>
      <p role="status" className="text-sm text-white/70">
        {status === "failed" && "The rounds didn't load. Check your connection and try again."}
      </p>
    </div>
  );

  if (rounds && finished) {
    return (
      <Results
        rounds={rounds}
        guesses={finished.guesses}
        sent={sent}
        onResend={() => send(finished.game)}
        settings={settings}
        onSettings={setSettings}
        again={startButton}
      />
    );
  }

  if (rounds) return <Play rounds={rounds} settings={settings} onSettings={setSettings} onFinish={finish} />;

  return (
    <section className="flex flex-col gap-5">
      <h2 className="text-xl font-semibold text-white">can you tell?</h2>
      <p>
        You&apos;ll see two cursors, A and B, going to the same targets. Each one is either a recording of a real person or
        one of my models. Guess which one is a real person: A, B, both or neither. There are {ROUNDS} rounds, and you&apos;ll
        see the answers at the end.
      </p>
      {startButton}
    </section>
  );
}
