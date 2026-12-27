import type {
  Decision,
  FactorInputs,
  FactorKey,
  FactorVoteDetail,
  FactorVotes,
  PaydayState,
  Vote,
} from '../types/trading';

/**
 * Factor rules aligned 100% with the Python backend (config.py / factors.py).
 */
export const FACTOR_META: Record<
  FactorKey,
  {
    label: string;
    shortLabel: string;
    question: string;
    ruleSummary: string;
    positiveRule: string;
    neutralRule: string;
    negativeRule: string;
  }
> = {
  trend: {
    label: 'Trend',
    shortLabel: 'Trend',
    question: 'Is the price above its 200-day average?',
    ruleSummary: 'Above 0% votes +1 · Exactly 0% votes 0 · Below 0% votes -1',
    positiveRule: 'Price is above its 200-day moving average (long-term uptrend).',
    neutralRule: 'Price sits exactly at its 200-day moving average.',
    negativeRule: 'Price is below its 200-day moving average (long-term downtrend).',
  },
  momentum: {
    label: 'Momentum',
    shortLabel: 'Momentum',
    question: 'Has the price moved meaningfully over the last 3 months (63 trading days)?',
    ruleSummary: 'Up more than +3% votes +1 · Between -3% and +3% votes 0 · Down more than -3% votes -1',
    positiveRule: 'Stock gained more than 3% over the last 63 trading days.',
    neutralRule: 'Stock moved within ±3% over the last 63 trading days.',
    negativeRule: 'Stock fell more than 3% over the last 63 trading days.',
  },
  rsi: {
    label: 'RSI',
    shortLabel: 'RSI',
    question: 'Has the price risen or fallen too fast over the last 14 days?',
    ruleSummary: 'Below 35 votes +1 (oversold) · 35 to 70 votes 0 · Above 70 votes -1 (overheated)',
    positiveRule: 'Below 35 — fell fast and may be cheap / due for a bounce.',
    neutralRule: 'Between 35 and 70 — normal, steady price movement.',
    negativeRule: 'Above 70 — rose very fast and may cool off or pull back.',
  },
  vix: {
    label: 'VIX',
    shortLabel: 'VIX',
    question: 'Is the broader market calm or scared?',
    ruleSummary: 'Below 20 votes +1 (calm) · 20 to 30 votes 0 (nervous) · Above 30 votes -1 (fear)',
    positiveRule: 'Below 20 — investors are calm and volatility is low.',
    neutralRule: 'Between 20 and 30 — investors are slightly nervous.',
    negativeRule: 'Above 30 — high market fear; system turns cautious.',
  },
  payday: {
    label: 'Payday',
    shortLabel: 'Payday',
    question: 'Is it near mid-month or month-end when US salaries and 401(k) money arrive?',
    ruleSummary: 'Days 13–16 or 28–3 vote +1 · All other trading days vote 0',
    positiveRule: 'Inside the mid-month (13th–16th) or month-end (28th–3rd) inflow window.',
    neutralRule: 'Regular trading day outside payday windows (adds 0).',
    negativeRule: 'Never votes -1 in the real Python engine.',
  },
};

export function voteTrend(pctVs200d: number): Vote {
  if (pctVs200d > 0) return 1;
  if (pctVs200d < 0) return -1;
  return 0;
}

export function voteMomentum(pct3m: number): Vote {
  if (pct3m > 3) return 1;
  if (pct3m < -3) return -1;
  return 0;
}

export function voteRsi(rsi: number): Vote {
  if (rsi < 35) return 1;
  if (rsi > 70) return -1;
  return 0;
}

export function voteVix(vix: number): Vote {
  if (vix < 20) return 1;
  if (vix > 30) return -1;
  return 0;
}

export function votePayday(window: PaydayState): Vote {
  return window === 'inflow' ? 1 : 0;
}

export function computeVotes(inputs: FactorInputs): FactorVotes {
  return {
    trend: voteTrend(inputs.trendPctVs200d),
    momentum: voteMomentum(inputs.momentum3mPct),
    rsi: voteRsi(inputs.rsiValue),
    vix: voteVix(inputs.vixValue),
    payday: votePayday(inputs.paydayWindow),
  };
}

export function computeTotal(votes: FactorVotes): number {
  return votes.trend + votes.momentum + votes.rsi + votes.vix + votes.payday;
}

export function computeDecision(total: number): Decision {
  if (total >= 3) return 'BUY';
  if (total <= -1) return 'SELL';
  return 'WAIT';
}

export function formatVote(vote: Vote | number): string {
  if (vote > 0) return `+${vote}`;
  return `${vote}`;
}

export function formatSignedPct(val: number, decimals = 1): string {
  const fixed = val.toFixed(decimals);
  return val > 0 ? `+${fixed}%` : `${fixed}%`;
}

export function paydayLabel(window: PaydayState): string {
  return window === 'inflow' ? 'Payday window (+1)' : 'Regular day (0)';
}

export function buildVoteDetails(inputs: FactorInputs): FactorVoteDetail[] {
  const votes = computeVotes(inputs);

  const trendReason =
    votes.trend === 1
      ? `The price is ${inputs.trendPctVs200d.toFixed(1)}% above its 200-day average: a long-term uptrend.`
      : votes.trend === -1
        ? `The price is ${Math.abs(inputs.trendPctVs200d).toFixed(1)}% below its 200-day average: a long-term downtrend.`
        : 'The price is exactly at its 200-day average.';

  const momentumReason =
    votes.momentum === 1
      ? `The price changed by ${formatSignedPct(inputs.momentum3mPct)} in 3 months: it is gaining strength.`
      : votes.momentum === -1
        ? `The price changed by ${formatSignedPct(inputs.momentum3mPct)} in 3 months: it is losing strength.`
        : `The price changed by only ${formatSignedPct(inputs.momentum3mPct)} in 3 months: no clear direction.`;

  const rsiReason =
    votes.rsi === 1
      ? `RSI is ${Math.round(inputs.rsiValue)}: the price fell fast, so it may be cheap.`
      : votes.rsi === -1
        ? `RSI is ${Math.round(inputs.rsiValue)}: the price rose very fast, so it may be expensive.`
        : `RSI is ${Math.round(inputs.rsiValue)}: neither too cheap nor too expensive.`;

  const vixReason =
    votes.vix === 1
      ? `VIX is ${inputs.vixValue.toFixed(1)}: the market is calm.`
      : votes.vix === -1
        ? `VIX is ${inputs.vixValue.toFixed(1)}: the market is scared.`
        : `VIX is ${inputs.vixValue.toFixed(1)}: the market is a little nervous.`;

  const paydayReason =
    votes.payday === 1
      ? 'It is near mid-month (13th–16th) or month end (28th–3rd), when salary money often arrives.'
      : 'It is not a payday period, so this factor adds nothing.';

  return [
    {
      key: 'trend',
      label: FACTOR_META.trend.label,
      question: FACTOR_META.trend.question,
      vote: votes.trend,
      valueLabel: `${formatSignedPct(inputs.trendPctVs200d)} vs 200d avg`,
      plainReason: trendReason,
      ruleSummary: FACTOR_META.trend.ruleSummary,
    },
    {
      key: 'momentum',
      label: FACTOR_META.momentum.label,
      question: FACTOR_META.momentum.question,
      vote: votes.momentum,
      valueLabel: `${formatSignedPct(inputs.momentum3mPct)} in 3M`,
      plainReason: momentumReason,
      ruleSummary: FACTOR_META.momentum.ruleSummary,
    },
    {
      key: 'rsi',
      label: FACTOR_META.rsi.label,
      question: FACTOR_META.rsi.question,
      vote: votes.rsi,
      valueLabel: `RSI ${Math.round(inputs.rsiValue)}`,
      plainReason: rsiReason,
      ruleSummary: FACTOR_META.rsi.ruleSummary,
    },
    {
      key: 'vix',
      label: FACTOR_META.vix.label,
      question: FACTOR_META.vix.question,
      vote: votes.vix,
      valueLabel: `VIX ${inputs.vixValue.toFixed(1)}`,
      plainReason: vixReason,
      ruleSummary: FACTOR_META.vix.ruleSummary,
    },
    {
      key: 'payday',
      label: FACTOR_META.payday.label,
      question: FACTOR_META.payday.question,
      vote: votes.payday,
      valueLabel: paydayLabel(inputs.paydayWindow),
      plainReason: paydayReason,
      ruleSummary: FACTOR_META.payday.ruleSummary,
    },
  ];
}
