import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { frame, textures } from "./drawing.mjs";
import { timeline } from "./timeline.mjs";

export type FigureNumber = 1 | 2 | 3 | 4 | 5 | 6;

export type Illustration = {
  title: string;
  description: string;
  caption: string;
  duration: number;
  height: [wide: number, narrow: number];
  draw: (scene: ReturnType<typeof frame>) => ReactNode;
};

const screenSize = typeof window === "undefined" ? null : window.matchMedia?.("(min-width: 576px)");

function compactLayout() {
  return screenSize ? !screenSize.matches : null;
}

function subscribe(resize: () => void) {
  const media = screenSize;
  if (!media) return () => {};
  media.addEventListener("change", resize);
  return () => media.removeEventListener("change", resize);
}

type Playback = { t: number; control: string | null };

function usePlayback(duration: number) {
  const element = useRef<HTMLElement>(null);
  const player = useRef<ReturnType<typeof timeline> | null>(null);
  const [state, setState] = useState<Playback>({ t: 1, control: null });

  useEffect(() => {
    if (!element.current || !window.matchMedia || !window.IntersectionObserver || !window.requestAnimationFrame) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const clock = timeline(
      duration,
      (t: number, control: string | null) => setState({ t, control }),
      (tick: FrameRequestCallback) => window.requestAnimationFrame(tick),
      (id: number) => window.cancelAnimationFrame(id),
    );
    player.current = clock;
    const onMotion = () => clock.motion(motion.matches);
    const onVisibility = () => clock.visibility(document.hidden);
    const observer = new IntersectionObserver(entries => {
      const last = entries[entries.length - 1];
      clock.intersection(last.isIntersecting ? last.intersectionRatio : 0);
    }, { threshold: [0, 0.01, 0.45] });

    onMotion();
    onVisibility();
    observer.observe(element.current);
    motion.addEventListener("change", onMotion);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", onMotion);
      document.removeEventListener("visibilitychange", onVisibility);
      clock.stop();
      player.current = null;
    };
  }, [duration]);

  return { ...state, element, toggle: () => player.current?.toggle() };
}

export function AnimatedFigure({ number, illustration }: {
  number: FigureNumber;
  illustration: Illustration;
}) {
  const { title, description, caption, duration, height, draw } = illustration;
  const id = useId();
  const { t, control, element, toggle } = usePlayback(duration);
  // Export both final compositions for CSS-only selection without JS. After
  // hydration draw only the visible size, retaining the clock across resizes.
  const narrow = useSyncExternalStore<boolean | null>(
    subscribe, compactLayout, () => null,
  );

  function plate(compact: boolean) {
    if (narrow !== null && narrow !== compact) return null;
    const prefix = id + (compact ? "small" : "large");
    const scene = frame(prefix, compact, t);
    return (
      <svg
        key={prefix}
        className={compact
          ? "mx-auto block w-full max-w-[400px] min-[576px]:hidden"
          : "hidden w-full min-[576px]:block"}
        role="img"
        aria-labelledby={prefix + "title"}
        aria-describedby={prefix + "desc"}
        viewBox={`0 0 ${scene.w} ${height[compact ? 1 : 0]}`}
        strokeWidth="1.15"
      >
        <title id={prefix + "title"}>{title}</title>
        <desc id={prefix + "desc"}>{description}</desc>
        {textures(prefix)}
        {draw(scene)}
      </svg>
    );
  }

  return (
    <figure ref={element} aria-labelledby={id} className="py-5 font-mono text-white [text-shadow:none] sm:py-8">
      <div className="flex min-h-11 items-center justify-between gap-3 border-t border-white/25 pt-1">
        <span id={id} className="text-[13px] leading-snug">
          <span className="text-white/70">fig. {String(number).padStart(2, "0")} — </span>{title}
        </span>
        <button
          type="button"
          aria-label={control ? `${control} figure ${number}, ${title}` : undefined}
          className={`min-h-11 w-14 shrink-0 cursor-pointer text-right text-xs text-white/75 underline decoration-white/35 underline-offset-4 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${control ? "" : "invisible"}`}
          disabled={!control}
          onClick={toggle}
        >
          {control}
        </button>
      </div>
      {plate(false)}
      {plate(true)}
      <figcaption className="mx-auto mt-3 max-w-prose font-sans text-base leading-snug text-white/80">
        {caption}
      </figcaption>
    </figure>
  );
}
