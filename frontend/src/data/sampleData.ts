/** Live Python Flask API endpoint documentation */
export const FLASK_API_ENDPOINTS = [
  {
    method: 'GET',
    path: '/api/decisions',
    purpose: 'Returns real latest adjusted prices, 1D %, ATR stop-loss estimates, 5-factor votes, and BUY/WAIT/SELL decisions for all 10 US stocks.',
    sampleResponse: `{
  "as_of": "2026-12-24",
  "vix": 14.8,
  "spy_close": 740.23,
  "stocks": [
    {
      "ticker": "GE",
      "decision": "BUY",
      "votes": { "trend": 1, "momentum": 1, "rsi": 0, "vix": 1, "volatility": 0 },
      "total": 3
    }
  ]
}`,
  },
  {
    method: 'GET',
    path: '/api/backtest',
    purpose: 'Returns real headline stats, $100,000 equity curve (Rules vs 10-stock hold vs SPY), 2023–2026 monthly return grids, factor ablation, and all 45 trades.',
    sampleResponse: `{
  "headline": {
    "startCapital": 100000,
    "systemAnnualReturnPct": 12.3,
    "systemMaxDrawdownPct": 10.9,
    "spyAnnualReturnPct": 19.4,
    "spyMaxDrawdownPct": 18.8
  }
}`,
  },
  {
    method: 'GET',
    path: '/api/learn/scenario?stock=AAPL&date=2026-12-24',
    purpose: 'Returns real 252-day adjusted price vs 200-day moving average series, actual factor inputs, and preset market regimes.',
    sampleResponse: `{
  "ticker": "AAPL",
  "date": "2026-12-24",
  "inputs": { "trendPctVs200d": 10.8, "momentum3mPct": 1.4, "rsiValue": 50.0, "vixValue": 14.8, "volatilityRatio": 0.94 }
}`,
  },
  {
    method: 'POST',
    path: '/api/learn/simulate',
    purpose: 'Runs the real Python decision engine and 10-trading-day similar-day lookup (2017–2022 design years) on any modified factor values.',
    sampleResponse: `{
  "votes": { "trend": 1, "momentum": 0, "rsi": 0, "vix": -1, "volatility": 1 },
  "total": 0,
  "decision": "WAIT",
  "similar_days": { "horizon_days": 10, "count": 120, "positive_share_pct": 54 }
}`,
  },
];
