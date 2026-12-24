import { useEffect, useEffectEvent, useState } from "react";
import type { Answer, Round } from "./rounds";
import { Stage, WIDE } from "./stage";
import { lessMotion } from "./ui";

const speeds = [
  { value: 0.25, label: "¼×", name: "Quarter speed" },
  { value: 0.5, label: "½×", name: "Half speed" },
  { value: 1, label: "1×", name: "Normal speed" },
  { value: 2, label: "2×", name: "Double speed" },
];

export type Settings = { speed: number; paths: boolean; overlay: boolean };

// A switch in the style of the site's tabs: white and underlined when on.
function Toggle({ on, onClick, label, name }: { on: boolean; onClick: () => void; label: string; name: string }) {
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

// The board of one round. It plays as soon as it appears, except with reduced
// motion. There is no pause, only a replay, so nobody can step through it frame
// by frame.
export function Player({ round, guess, settings, onSettings, onPlay, children }: {
  round: Round;
  guess?: Answer;
  settings: Settings;
  onSettings: (settings: Settings) => void;
  onPlay?: (at: number) => void;
  children?: React.ReactNode; // between the board and its controls
}) {
  const [auto] = useState(() => !lessMotion());
  const [run, setRun] = useState(auto ? 1 : 0);
  const [playing, setPlaying] = useState(auto);

  const played = useEffectEvent(() => onPlay?.(performance.now()));
  useEffect(() => {
    if (run) played();
  }, [run]);

  return (
    <div className={`flex flex-col gap-3 ${WIDE}`}>
      <Stage
        round={round}
        guess={guess}
        run={run}
        speed={settings.speed}
        paths={settings.paths || guess !== undefined}
        overlay={settings.overlay}
        onEnd={() => setPlaying(false)}
      />
      {children}
      <div className="-mx-2 flex flex-wrap items-center justify-between text-sm sm:justify-start sm:gap-x-6">
        <button
          type="button"
          // Not `disabled`: that would drop the keyboard focus in the middle of a round.
          aria-disabled={playing}
          onClick={() => {
            if (playing) return;
            setRun(run + 1);
            setPlaying(true);
          }}
          className="group min-h-11 w-16 cursor-pointer px-2 text-left text-white outline-none transition-colors duration-150 ease-out aria-disabled:cursor-default aria-disabled:text-white/60"
        >
          <span className="rounded-sm group-focus-visible:outline-2 group-focus-visible:outline-offset-[6px] group-focus-visible:outline-white">
            {playing ? "playing" : run ? "replay" : "play"}
          </span>
        </button>
        <div role="group" aria-label="Speed" className="flex">
          {speeds.map(({ value, label, name }) => (
            <Toggle key={value} on={settings.speed === value} label={label} name={name} onClick={() => onSettings({ ...settings, speed: value })} />
          ))}
        </div>
        <div className="flex">
          <Toggle on={settings.paths} label="paths" name="Show paths" onClick={() => onSettings({ ...settings, paths: !settings.paths })} />
          <Toggle on={settings.overlay} label="overlay" name="Overlay the cursors" onClick={() => onSettings({ ...settings, overlay: !settings.overlay })} />
        </div>
      </div>
    </div>
  );
}
