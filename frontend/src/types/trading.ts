export type Vote = -1 | 0 | 1;

export type Decision = 'BUY' | 'WAIT' | 'SELL';

export type FactorKey = 'trend' | 'momentum' | 'rsi' | 'vix' | 'volatility';

export interface FactorInputs {
  /** % difference between current price and 200-day average */
  trendPctVs200d: number;
  /** 3-month (63 trading days) % price change */
  momentum3mPct: number;
  /** RSI 14-day value (0-100) */
  rsiValue: number;
  /** CBOE VIX fear index value */
  vixValue: number;
  /** Stock Volatility Ratio: 20-day daily std / 60-day daily std */
  volatilityRatio: number;
}

export interface FactorVoteDetail {
  key: FactorKey;
  label: string;
  question: string;
  vote: Vote;
  valueLabel: string;
  plainReason: string;
  ruleSummary: string;
}

export interface FactorVotes {
  trend: Vote;
  momentum: Vote;
  rsi: Vote;
  vix: Vote;
  volatility: Vote;
}

export interface StockDecisionRow {
  ticker: string;
  company: string;
  sector: string;
  samplePrice: number;
  sampleChangePct: number;
  atr: number;
  stopEst: number;
  votes: FactorVotes;
  inputs: FactorInputs;
  total: number;
  decision: Decision;
  reason: string;
  isReferenceExample: boolean;
  asOfLabel: string;
}

export interface RulesConfig {
  trend_days: number;
  momentum_days: number;
  momentum_limit_pct: number;
  rsi_days: number;
  rsi_low: number;
  rsi_high: number;
  vix_calm: number;
  vix_fear: number;
  vol_short_days: number;
  vol_long_days: number;
  vol_calm: number;
  vol_wild: number;
  buy_score: number;
  sell_score: number;
  stop_atr: number;
  risk_per_trade_pct: number;
  max_position_pct: number;
  max_drawdown_pct: number;
  cost_pct: number;
  monthly_target_pct: number;
}

export interface DecisionsApiResponse {
  as_of: string;
  vix: number;
  spy_close: number;
  spy_change_pct: number;
  rules: RulesConfig;
  stocks: StockDecisionRow[];
}

export interface PricePoint {
  dayLabel: string;
  price: number;
  ma200: number;
  isSelectedDay?: boolean;
  isMomentumStart?: boolean;
}

export interface SimilarDayOutcome {
  horizon_days: number;
  count: number;
  positive_share_pct: number | null;
  avg_return_pct: number | null;
  normal_up_pct: number;
  normal_return_pct: number;
}

export interface LearnScenarioApiResponse {
  id: string;
  ticker: string;
  company: string;
  sector: string;
  date: string;
  dateLabel: string;
  first_day: string;
  last_day: string;
  momentum_start_label: string;
  inputs: FactorInputs;
  votes: FactorVotes;
  total: number;
  decision: Decision;
  priceSeries: PricePoint[];
  presets: { label: string; date: string }[];
}

export interface SimulateApiResponse {
  inputs: FactorInputs;
  votes: FactorVotes;
  total: number;
  decision: Decision;
  why: string;
  explanations: Record<FactorKey, string>;
  similar_days: SimilarDayOutcome;
}

export interface BacktestHeadline {
  periodLabel: string;
  startCapital: number;
  systemAnnualReturnPct: number;
  systemTotalReturnPct: number;
  systemSharpe: number;
  systemMaxDrawdownPct: number;
  systemWinRatePct: number;
  systemTrades: number;
  systemAvgInvestedPct: number;
  systemAvgMonthPct: number;
  systemTargetMonthsPct: number;
  systemAvgWin: number;
  systemAvgLoss: number;
  systemWorstTradePct: number;
  basketAnnualReturnPct: number;
  basketMaxDrawdownPct: number;
  basketSharpe: number;
  spyAnnualReturnPct: number;
  spyMaxDrawdownPct: number;
  spySharpe: number;
}

export interface EquityPoint {
  date: string;
  month: string;
  systemValue: number;
  basketValue: number;
  spyValue: number;
  systemDd: number;
  spyDd: number;
}

export interface MonthlyReturnCell {
  year: number;
  monthIndex: number;
  monthLabel: string;
  systemPct: number | null;
  spyPct: number | null;
}

export interface TradeRow {
  stock: string;
  buy_date: string;
  buy_price: number;
  sell_date: string;
  sell_price: number;
  shares: number;
  profit: number;
  profit_pct: number;
  account_pct: number;
  buy_reason: string;
  sell_reason: string;
}

export interface AblationRow {
  test: string;
  cagr: number;
  sharpe: number;
  drawdown: number;
  trades: number;
}

export interface BacktestApiResponse {
  headline: BacktestHeadline;
  years: number[];
  equity_curve: EquityPoint[];
  monthly_returns: MonthlyReturnCell[];
  comparison: { columns: string[]; rows: (string | number)[][] };
  ablation: AblationRow[];
  trades: TradeRow[];
}

export type AppView = 'decisions' | 'backtest' | 'learn' | 'guide';
