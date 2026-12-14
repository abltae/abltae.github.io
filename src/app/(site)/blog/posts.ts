import type { FigureNumber } from "./simulation-ui";

type FinancePost = {
  title: string;
  description: string;
  introduction: string[];
  sections: { heading: string; body: (string | FigureNumber)[] }[];
};

export const financePosts = {
  "continuous-accounting": {
    title: "Continuous Accounting & Autonomous Close",
    description: "Follow a supplier invoice from purchase order to ledger and see how each new event changes the cash forecast.",
    introduction: [
      "On the last day of the month, finance teams often discover work that was waiting for them all month. A receiving record never made it into the accounting system. One entity recorded an intercompany transfer that its counterpart missed. A cash forecast built from last Friday’s spreadsheet still expects a payment that arrived yesterday. A continuous close moves those checks closer to the events that created them, so the finance team can investigate while the evidence is still fresh.",
    ],
    sections: [
      {
        heading: "Match the evidence as it arrives",
        body: [
          "A three-way match brings together the purchase order, the receiving record, and the supplier invoice. Suppose the order authorizes 120 units at $200 each.",
          1,
          "In this example, the supplier sends its invoice before the warehouse confirms delivery. Each system assigns its own document number. The order reference ties the three records together.",
          2,
          "The invoice creates a payable estimate, but the agent waits for receiving evidence before releasing the hold. If the warehouse confirms 120 units and the invoice bills 125, the agent opens a $1,000 exception with links to the three records. A supplier credit note can clear it once a reviewer validates the adjustment.",
          3,
          "The agent’s useful work starts before it can post anything. It can retrieve documents, identify missing evidence, suggest an owner, and assemble an audit trail. Validation rules govern which entries it may post and how much discretion it has. Payment authorization stays a separate step.",
          "Follow the matching case. Assume the buyer holds the goods as inventory and has made no earlier accrual for the delivery. Once the evidence agrees, the buyer can record the goods and the amount owed in one entry.",
          4,
        ],
      },
      {
        heading: "Reconcile across entities and forecast from the same events",
        body: [
          "An intercompany agent can pair transfer records by a shared reference, currency, and effective date. When one entity is missing an entry, the agent can find the counterparty record and route the suggested correction for review. An internal transfer can change each entity’s liquidity while leaving consolidated cash unchanged. In this case, Entity B posts a reviewed $8,000 correction against the shared transfer reference.",
          "A forecast needs both the current bank balance and dated expectations. A new supplier invoice adds an expected outflow even if matching is still open. When a customer payment settles, cash rises and the forecast removes the expected receipt. Updating both together prevents the same money from being counted twice.",
          5,
        ],
      },
      {
        heading: "A close still needs sign-off",
        body: [
          "A ledger that is current throughout the month gives controllers more time to assess judgment-heavy items such as accruals, estimates, and period cutoffs. Each automated posting should retain source documents, the policy that allowed the action, and the approval record when one was required. A stable source event ID lets the system recognize a retried event and avoid posting it twice.",
          6,
          "The forecast is a working view that changes as evidence arrives. A signed-off period needs a reproducible view of the ledger, the evidence available at the cutoff, and the adjustments approved after review.",
        ],
      },
    ],
  },
  "machine-to-machine-treasury": {
    title: "Machine-to-Machine (M2M) Treasury & Payments",
    description: "Run a treasury cycle with an operating reserve, a choice of payment rail, and a threshold for currency exposure.",
    introduction: [
      "A treasury team makes the same decisions at different speeds. Supplier bills come due throughout the day, bank balances change after each settlement, and currency exposure moves as invoices are issued or paid. A treasury agent can monitor those inputs and execute a limited set of actions through a programmable wallet or bank API. The treasury team writes the policy that connects each signal to an allowed action.",
    ],
    sections: [
      {
        heading: "Keep enough cash for operations",
        body: [
          "As a service runs, its software generates a $25 payment request for the provider. The agent collects 40 such invoices for this cycle.",
          1,
          "Imagine an account with $120,000 and a policy that protects an operating reserve. The agent verifies the available balance and accounts for queued disbursements before calculating how much can move into an approved overnight instrument. Here the invoices have approval and the operating reserve is $70,000.",
          2,
          "The agent can choose among eligible payment rails for small invoices. A bank API can send authorized fiat payments. A programmable wallet can send eligible stablecoin payments when the recipient and asset are approved. The useful comparison includes fees, finality, funding, and reconciliation. A cheap transfer can still be a poor fit if the supplier cannot receive it. In this example both rails are funded, the supplier accepts the approved stablecoin and the agent selects the lower fee.",
          3,
        ],
      },
      {
        heading: "Track when money actually moves",
        body: [
          "A submitted instruction, a confirmed settlement, and a reconciled ledger entry are distinct events. Store the payment instruction’s unique ID and use it to check status after a timeout. If the rail supports idempotency keys, reuse the original key when retrying. This matters for both bank APIs and wallet transfers, where the consequences of repeating an instruction differ.",
          4,
          "Give the agent scoped credentials, an approved counterparty list, and transaction limits. The record for each decision should show the balance it observed, the policy it evaluated, and the resulting settlement evidence. Those details make it possible to explain why a cycle paid, hedged, swept, or waited.",
        ],
      },
      {
        heading: "Use a threshold to size an FX hedge",
        body: [
          "A team with foreign-currency receivables and payables can calculate its net open exposure and evaluate it against a policy limit. In the example below, exposure above $75,000 triggers a hedge sized to bring the open amount back to the limit. A live workflow also needs defined instruments, maturity bands, and approval limits. Pending trades must count toward the policy check so a delayed confirmation does not lead to a duplicate hedge. The example assumes the hedge has pre-funded collateral.",
          5,
        ],
      },
      {
        heading: "Put excess cash to work",
        body: [
          "A sweep cap limits how much the agent can move in a cycle. A production policy would also account for bank cutoffs, settlement timing, and when the swept cash can be recalled. Here the policy allows up to $60,000 overnight at an illustrative annual rate of 4%.",
          6,
        ],
      },
    ],
  },
  "agentic-market-microstructure": {
    title: "Agentic Market Microstructure & Systemic Risk",
    description: "Stress-test a market and see how agents reacting to the same signal can thin out quotes and raise trading costs.",
    introduction: [
      "A market maker decides how much inventory to carry and how much size to quote at each price. An agent making those decisions might summarize news, estimate risk, and update limits much faster than its operator can review individual quotes. If many firms use similar models, inputs, or risk rules, the speed of those decisions can matter at the scale of the whole order book.",
    ],
    sections: [
      {
        heading: "How quotes form a market",
        body: [
          "Each bid offers to buy, each ask to sell. Together the resting orders in this example supply $10 million in quoted depth.",
          1,
        ],
      },
      {
        heading: "When separate decisions become a common trade",
        body: [
          "Suppose a sharp price move trips a risk signal. One market maker can protect its inventory by quoting less size or widening its spread.",
          2,
          "Shared foundation models are one potential source of correlation. Training data, market feeds, execution policies, and risk limits can matter as much as the model itself. In this illustration, agents following one rule supply 70% of the depth.",
          3,
          "If many agents interpret the signal similarly and withdraw at once, an incoming sell order meets a shallower book and may trade across more price levels. That price move can trigger additional defensive decisions, even among agents that had no direct contact with one another. The common rule ramps up withdrawals between 35 and 75 stress points. The example stops at 65 out of 100.",
          4,
        ],
      },
      {
        heading: "Watch depth, spreads, and recovery together",
        body: [
          "During stress, a narrow quote with very little size can coexist with high trading costs for a large order. Displayed depth, quoted spreads, execution impact, and the time it takes the book to refill describe different parts of the same episode. A stress test can vary model overlap, feed latency, and the concentration of liquidity at each venue to see when a shared response becomes material.",
          "The model scales both the quoted spread and the impact of a $1 million sale inversely with the depth left in the book. One basis point (bp) is 0.01%.",
          5,
          "Hold stress at 65 and change who supplies the quotes. A market with diverse rules can retain more depth under the same shock, giving the next order more room to trade.",
          6,
        ],
      },
      {
        heading: "Preserve the evidence behind an order",
        body: [
          "If an autonomous strategy generates order activity that raises market-manipulation concerns, investigators may need to reconstruct who approved the strategy, what objectives and constraints it ran under, which version was active, and how the operator responded to alerts. The answer to who is responsible depends on the facts, the operator’s role, and the applicable rules.",
          "Retaining model and policy versions alongside timestamped market inputs, decisions, and order acknowledgments gives operators a way to reconstruct that sequence. It also helps reviewers distinguish a broadly shared reaction to stress from conduct that needs closer investigation.",
        ],
      },
    ],
  },
} satisfies Record<string, FinancePost>;

export type FinancePostSlug = keyof typeof financePosts;

export const financePostSlugs = Object.keys(financePosts) as FinancePostSlug[];
