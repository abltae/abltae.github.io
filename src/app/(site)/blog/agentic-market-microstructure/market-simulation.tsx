"use client";

import { useState } from "react";
import { Bar, Metric, Simulation, Slider } from "../simulation-ui";

const baselineDepth = 10_000_000;

function remainingFraction(stress: number, commonShare: number) {
  const diversifiedWithdrawal = 0.35 * stress / 100;
  const commonWithdrawal = 0.85 * Math.min(1, Math.max(0, (stress - 35) / 40));
  const weight = commonShare / 100;

  return 1 - (weight * commonWithdrawal + (1 - weight) * diversifiedWithdrawal);
}

function formatDepth(fraction: number) {
  return `$${(baselineDepth * fraction / 1_000_000).toFixed(2)}M`;
}

export function MarketSimulation() {
  const [stress, setStress] = useState(65);
  const [commonShare, setCommonShare] = useState(70);

  const depth = remainingFraction(stress, commonShare);
  const reference = remainingFraction(stress, 0);
  const spread = 5 / depth;
  const executionImpact = 12 / depth;

  return (
    <Simulation
      heading="Stress-test the order book"
      instructions="Begin with $10M of quoted depth. Raise market stress and change how much depth comes from agents using the same risk rule. Compare the result with a diversified market under the same shock."
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Slider label="Market stress" value={stress} displayValue={`${stress} / 100`} min={0} max={100} step={1} onChange={setStress} />
        <Slider label="Depth using a common rule" value={commonShare} displayValue={`${commonShare}%`} min={0} max={100} step={1} onChange={setCommonShare} />
      </div>

      <div className="space-y-3 rounded-lg border border-white/15 p-3 sm:p-4">
        <p className="text-sm font-semibold text-white">Quoted depth remaining</p>
        <Bar label="Diversified market" value={formatDepth(reference)} percent={reference * 100} reference />
        <Bar label="Selected market" value={formatDepth(depth)} percent={depth * 100} />
      </div>

      <dl className="grid gap-2 sm:grid-cols-2">
        <Metric
          label="Quoted spread"
          value={`${spread.toFixed(1)} bps`}
          detail={`${(5 / reference).toFixed(1)} bps in the diversified market.`}
        />
        <Metric
          label="Impact of a $1M sell order"
          value={`${executionImpact.toFixed(1)} bps`}
          detail={`${(12 / reference).toFixed(1)} bps in the diversified market.`}
        />
      </dl>

      <p className="text-xs leading-relaxed text-white/70">
        In this example, withdrawals under the common rule ramp up between 35 and 75 stress points.
        Spread and price impact rise in inverse proportion to remaining depth. One basis point is 0.01%.
      </p>
    </Simulation>
  );
}
