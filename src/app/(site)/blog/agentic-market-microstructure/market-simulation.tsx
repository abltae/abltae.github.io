"use client";

import { AnimatedFigure, type FigureNumber, type Illustration } from "../simulation-ui";
import { quotes, signal, correlation, withdrawal, impact, fragility } from "./plates.mjs";

const illustrations: Record<FigureNumber, Illustration> = {
  1: {
    title: "independent quotes",
    description: "Ten market makers send bids and asks at different times. Five bid levels and five ask levels fill to $10 million in total.",
    caption: "Resting buy orders form the solid bids. Hatched asks supply the other side of the market.",
    duration: 6000,
    height: [280, 292],
    draw: quotes,
  },
  2: {
    title: "a shared signal",
    description: "A wave of market stress reaches ten agents. Some reduce their quotes while others continue to make markets.",
    caption: "A signal can reach every firm without producing the same decision at each one.",
    duration: 5200,
    height: [292, 300],
    draw: signal,
  },
  3: {
    title: "correlated responses",
    description: "Four illustrative pulse trains converge in time while two keep distinct rhythms. No messages pass between agents.",
    caption: "The aligned pulses mark simultaneous risk decisions. Separate agents can act in unison because their policies resemble one another.",
    duration: 6000,
    height: [306, 324],
    draw: correlation,
  },
  4: {
    title: "liquidity withdrawal",
    description: "At stress 65, the market with 70% common-rule depth shrinks from $10 million to $4.855 million. The quoted spread widens from 5 to 10.3 basis points.",
    caption: "As bids and asks retreat, less size remains and the best quotes move farther apart.",
    duration: 5600,
    height: [290, 298],
    draw: withdrawal,
  },
  5: {
    title: "one sale, two books",
    description: "An illustrative $1 million sale fills one baseline bid or two stressed bids plus $29,000 of a third. The model’s impact rises from 12 to 24.7 basis points.",
    caption: "Ticks show illustrative price levels. The model estimates impact from depth alone. The quoted spread measures the gap between best prices, and neither figure gives the full cost of execution.",
    duration: 6300,
    height: [334, 594],
    draw: impact,
  },
  6: {
    title: "fragility under stress",
    description: "At the same 65-point shock, diversified quoting retains $7.725 million. A market with 70% of depth under one policy retains $4.855 million. Price moves may prompt another risk review.",
    caption: "When many firms cut exposure together, the next trade can move prices enough to trigger another round of risk checks.",
    duration: 6600,
    height: [334, 362],
    draw: fragility,
  },
};

export function MarketFigure({ number }: { number: FigureNumber }) {
  return <AnimatedFigure number={number} illustration={illustrations[number]} />;
}
