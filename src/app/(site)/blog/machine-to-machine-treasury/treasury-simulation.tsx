"use client";

import { AnimatedFigure, type FigureNumber, type Illustration } from "../simulation-ui";
import { instruction, policy, rails, settlement, exposure, overnight } from "./plates.mjs";

const illustrations: Record<FigureNumber, Illustration> = {
  1: {
    title: "a payment request",
    description: "The service agent records usage and issues instruction TX-01 for 25 USD to the provider. The batch will contain 40 invoices.",
    caption: "The agent turns a completed service into a structured payment request. The money stays in the account.",
    duration: 4500,
    height: [232, 266],
    draw: instruction,
  },
  2: {
    title: "the policy boundary",
    description: "Forty approved $25 invoices pass the payee, limit, cash and $70,000 reserve checks. Protecting the full $120,000 would stop the same batch.",
    caption: "Even the higher $40 fee leaves $118,960 available, comfortably above the $70,000 floor.",
    duration: 5800,
    height: [306, 328],
    draw: policy,
  },
  3: {
    title: "selecting a rail",
    description: "For 40 invoices, the bank API costs $1 per invoice or $40 total. The eligible stablecoin wallet costs five cents per invoice or $2 total.",
    caption: "The funded wallet costs less for this recipient. A different asset or payee could rule it out.",
    duration: 4900,
    height: [254, 272],
    draw: rails,
  },
  4: {
    title: "submission and settlement",
    description: "Forty $25 units cross to the provider. Submission commits $1,000 and pays a $2 fee. The sender has $118,998 available when the provider receives $1,000.",
    caption: "The principal stays in transit until confirmation. The sender’s available cash, transfer and fee always add up to $120,000.",
    duration: 5800,
    height: [298, 330],
    draw: settlement,
  },
  5: {
    title: "sizing the hedge",
    description: "Dollar-equivalent FX exposure accumulates to $100,000. A $25,000 hedge brings residual exposure back to the $75,000 threshold.",
    caption: "The hedge offsets just the excess. The remaining $75,000 is still exposed to exchange rates.",
    duration: 5700,
    height: [264, 282],
    draw: exposure,
  },
  6: {
    title: "the overnight sweep",
    description: "Of $118,998 after settlement, $70,000 stays in operations and $48,998 moves overnight. One day at 4% per year earns about $5.37.",
    caption: "The $60,000 cap leaves room to sweep all eligible excess. The operating account keeps its full reserve.",
    duration: 5900,
    height: [296, 306],
    draw: overnight,
  },
};

export function TreasuryFigure({ number }: { number: FigureNumber }) {
  return <AnimatedFigure number={number} illustration={illustrations[number]} />;
}
