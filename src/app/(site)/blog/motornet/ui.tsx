import { useEffect, useRef, useState } from "react";
import { LIVES } from "./scoring";
import { ARROW } from "./stage";

export const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white";
export const primary = `min-h-11 cursor-pointer rounded-[5px] bg-white px-5 font-semibold text-black transition-opacity duration-150 ease-out [text-shadow:none] hover:opacity-85 active:opacity-70 disabled:cursor-not-allowed disabled:bg-[#737373] disabled:opacity-100 ${focusRing}`;
export const textLink = `hit-area cursor-pointer text-white underline decoration-white/30 underline-offset-4 transition-[text-decoration-color] duration-150 ease-out hover:decoration-white focus-visible:rounded-sm active:text-white/70 ${focusRing}`;

export const lessMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Arrow({ className, ...rest }: React.SVGProps<SVGPathElement>) {
  return <path d={`M${ARROW.map(point => point.join(" ")).join("L")}Z`} className={className} {...rest} />;
}

/** Lives are cursors; a lost one drops out and leaves its outline. */
export function Lives({ left }: { left: number }) {
  return (
    <p className="flex gap-2">
      <span className="sr-only">
        {left} of {LIVES} lives left
      </span>
      {Array.from({ length: LIVES }, (_, i) => (
        <svg key={i} aria-hidden viewBox="-1 -1 15 22" className="h-5 w-auto overflow-visible">
          <Arrow className="fill-black/60 stroke-white/45" />
          <Arrow className="life fill-white" data-lost={i < left ? undefined : ""} />
        </svg>
      ))}
    </p>
  );
}

/** A number that counts to its new value. */
export function Count({ value, from = value }: { value: number; from?: number }) {
  const [shown, setShown] = useState(from);
  const current = useRef(from);

  useEffect(() => {
    const start = current.current;
    if (start === value) return;
    const began = performance.now();
    const length = lessMotion() ? 0 : 500;
    let frame = requestAnimationFrame(function tick(now) {
      const t = length ? Math.min(Math.max((now - began) / length, 0), 1) : 1;
      current.current = Math.round(start + (value - start) * (1 - (1 - t) ** 3));
      setShown(current.current);
      if (t < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return (
    <>
      <span aria-hidden className="tabular-nums">
        {shown.toLocaleString("en-US")}
      </span>
      <span className="sr-only">{value.toLocaleString("en-US")}</span>
    </>
  );
}
