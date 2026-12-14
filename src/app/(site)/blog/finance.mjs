// The three examples use USD. FX exposure is stated in dollar equivalents.
export const dollars = new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD", maximumFractionDigits: 0,
}).format;
export const cents = new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD",
}).format;

export const supplier = {
  units: 120, unitPrice: 200, openingCash: 120_000, receipt: 30_000,
};

export function invoice(units = supplier.units) {
  const amount = units * supplier.unitPrice;
  return { amount, excess: amount - supplier.units * supplier.unitPrice };
}

// A held bill still enters the forecast at face value pending a reviewed credit.
export function forecast(payable, received = false) {
  const bank = supplier.openingCash + (received ? supplier.receipt : 0);
  const due = received ? 0 : supplier.receipt;
  return { bank, projected: bank + due - payable };
}

export const treasury = {
  openingCash: 120_000, count: 40, price: 25, reserve: 70_000,
  exposure: 100_000, limit: 75_000, sweepCap: 60_000, annualRate: 0.04,
  fees: { bank: 1, wallet: 0.05 },
};

export function hedge(exposure) {
  const covered = Math.max(0, exposure - treasury.limit);
  return { covered, open: exposure - covered };
}

export function payment(rail, reserve = treasury.reserve) {
  const { count, price, fees, openingCash, sweepCap, annualRate } = treasury;
  const principal = count * price;
  const fee = count * fees[rail];
  const eligible = openingCash - principal - fee >= reserve;
  const available = openingCash - (eligible ? principal + fee : 0);
  const sweep = Math.min(sweepCap, Math.max(0, available - reserve));
  return {
    eligible, principal, fee, available, sweep,
    operating: available - sweep,
    interest: sweep * annualRate / 365,
  };
}

// Submission commits the batch and pays the fee. Confirmation clears transit.
export function balances(batch, submitted, confirmed) {
  const sent = submitted && batch.eligible;
  return {
    available: sent ? batch.available : treasury.openingCash,
    transit: sent && !confirmed ? batch.principal : 0,
    settled: sent && confirmed ? batch.principal : 0,
    fee: sent ? batch.fee : 0,
  };
}

export const market = { depth: 10_000_000, stress: 65, common: 70, sell: 1_000_000 };

export function book(stress, commonShare = market.common) {
  const diversified = 0.35 * stress / 100;
  const common = 0.85 * Math.min(1, Math.max(0, (stress - 35) / 40));
  const weight = commonShare / 100;
  const fraction = 1 - (weight * common + (1 - weight) * diversified);
  return {
    fraction, depth: market.depth * fraction,
    spread: 5 / fraction, impact: 12 / fraction,
  };
}

// Illustrative geometry only. The original impact model uses total depth,
// independent of the drawing's split into five equal levels on either side.
export function bidLevels(depth, sold) {
  const quantity = depth / 10;
  return Array.from({ length: 5 }, (_, i) => ({
    quantity,
    filled: Math.min(quantity, Math.max(0, sold - i * quantity)),
  }));
}
