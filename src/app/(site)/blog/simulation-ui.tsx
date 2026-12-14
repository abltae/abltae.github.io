import type { ReactNode } from "react";

export const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
}).format;

export const dollarsAndCents = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
}).format;

export const controlClass =
  "min-h-11 rounded-md border border-white/30 bg-black/40 px-3 text-sm text-white hover:border-white/65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200 disabled:cursor-default disabled:opacity-45 disabled:hover:border-white/30";

export function Simulation({
  heading,
  instructions,
  children,
}: {
  heading: string;
  instructions: string;
  children: ReactNode;
}) {
  return (
    <section aria-label={heading} className="space-y-6 rounded-xl border border-emerald-200/30 bg-neutral-950 p-4 text-base [text-shadow:none] sm:p-6">
      <header className="space-y-2">
        <h2 className="text-2xl font-semibold tracking-tight text-white">{heading}</h2>
        <p className="text-sm leading-relaxed text-white/75">{instructions}</p>
      </header>
      {children}
    </section>
  );
}

export function Slider({
  label,
  value,
  displayValue,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  displayValue: string;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block space-y-1">
      <span className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm text-white">
        {label}
        <span aria-hidden className="font-mono tabular-nums text-emerald-200">{displayValue}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={displayValue}
        onChange={event => onChange(event.currentTarget.valueAsNumber)}
        className="block h-8 w-full cursor-pointer rounded accent-emerald-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200"
      />
    </label>
  );
}

export function Bar({
  label,
  value,
  percent,
  reference = false,
}: {
  label: string;
  value: string;
  percent: number;
  reference?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap justify-between gap-x-3 text-sm">
        <span className="text-white/80">{label}</span>
        <span className="font-mono tabular-nums text-white">{value}</span>
      </div>
      <div aria-hidden className="h-2.5 overflow-hidden rounded-sm bg-white/15">
        <div
          className={`h-full rounded-sm motion-safe:transition-[width] ${reference ? "bg-white/60" : "bg-emerald-200"}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

export function Metric({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="min-w-0 rounded-md border border-white/15 bg-white/5 p-3">
      <dt className="text-sm font-semibold text-white/90">{label}</dt>
      <dd className="mt-1 font-mono text-base tabular-nums text-emerald-200">{value}</dd>
      <dd className="mt-1 break-words text-xs leading-relaxed text-white/75">{detail}</dd>
    </div>
  );
}
