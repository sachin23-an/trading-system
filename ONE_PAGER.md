# One page: design, limits and AI log

## Design

Ten large US stocks across sectors. After each close, five factors vote +1, 0 or -1. **Total +3 or more: BUY. -1 or less: SELL. Else: WAIT.** Trades execute at the next open.

| Factor | Reason | Sharpe without it (0.67 with all five) |
|---|---|---|
| Trend (200-day avg) | Avoid long falls | 0.31 |
| Momentum (3 months) | Strength persists | 0.36 |
| RSI (14 days) | Avoid chasing spikes | 0.67 |
| VIX | Avoid scared markets | 0.33 |
| Volatility Ratio (ours) | 20d vs 60d swings; prefer calm stocks | 0.41 |

**Risk:** 1% planned risk per trade, 4×ATR stop, max 5 stocks (20% each), 15% drawdown halt, 0.10% cost per side. **Learn page:** guided "what if" lessons let beginners tweak factors, guess first, and inspect the Python engine's vote sum and reasons.

## Test Results

Rules beat logistic regression on design years 2017–2022 (Sharpe 0.67 vs 0.10; SPY 0.63). **We ran the 2023–2026 test twice.** Version 1 used a Payday factor and returned 12.3%/year. Replacing it with Volatility Ratio improved design Sharpe (0.67 vs 0.52), but the second test returned 9.1%. We report the second result; because we saw these years once already, they are no longer fully unseen.

| Metric (2023–2026) | Result |
|---|---|
| Return / year | 9.1% (SPY 19.4%, 10-stock hold 25.3%) |
| Largest drawdown | -11.0% (within 15% limit) |
| Win rate / trades | 39% of 49; avg win $3,846, loss -$1,064 |
| 1% monthly target | Avg 0.76%; hit in 46% of months |

## Limits

- **Trailed holding:** earned less, partly because about 27% stayed in cash.
- **RSI added little: Sharpe was 0.67 with or without it.** Volatility Ratio was the only factor monotonic in 10-day forward returns (+0.56%, +0.32%, +0.19%).
- 1% risk is a plan, not a cap (worst trade: -1.08%). 49 trades is a small sample.
- Stocks were picked from memory of 2015 leaders (survivorship bias). Cash earns no interest; taxes are ignored.

## Left out, and why

Short selling, options, and leverage (harder risk to explain), news data (hard to test fairly), and complex ML (logistic regression lost to simple rules).

## AI log

- **My decisions:** US stock universe, voting rules, keeping rules over ML, the Learn Lab concept, switching Payday to Volatility Ratio, Flask over Streamlit, and reporting both test runs.
- **AI helped with:** React frontend design/integration, code/tests, deployment debugging, and drafting docs.
- **AI errors & fixes:** Initial 2×ATR stop was too tight (widened to 4×ATR); ties favored Apple (changed to momentum); mockup used different thresholds/sample data (aligned to Python backend); rejected AI's Indian index plan and Streamlit UI.
