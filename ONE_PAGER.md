# One page: design, limits and AI log

## Design

Ten large US stocks from different sectors. After each close, five factors vote +1, 0 or -1.
**A total of 3 or more means buy, -1 or less means sell, anything else means wait.** Trades happen at the next open.

| Factor | Why we chose it | Sharpe without it (0.67 with all five) |
|---|---|---|
| Trend: 200-day average | Avoid long falls | 0.31 |
| Momentum: 3 months | Strength often continues | 0.36 |
| RSI: 14 days | Avoid buying after a fast rise | 0.67 |
| VIX | Avoid scared markets | 0.33 |
| Volatility Ratio (our own) | 20-day vs 60-day swings: prefer calm, steady stocks over turbulent ones | 0.41 |

The Volatility Ratio (`< 0.85x` = `+1`, `> 1.25x` = `-1`) replaced our earlier Payday calendar factor because it measures real stock-specific risk and showed monotonic 10-day forward returns on design years (`+0.56%`, `+0.32%`, `+0.19%`).

**Risk:** plan to lose 1% per trade, stop 4 x ATR below entry, at most 5 stocks and 20% in each. Sell everything and stop after a 15% drawdown. Each buy and sell costs 0.10%.

**Learn page (extra):** Dumroo builds AI for education, so a beginner can try guided "what if" lessons, change the five factors, guess first, then see the simple vote sum, the decision, and the reason for each vote. It uses the same Python decision engine as the backtest.

## Test

Settings were chosen on 2017-2022. We compared the rules with logistic regression there, and the rules won (Sharpe 0.67 against 0.10, beating SPY's 0.63). We ran the 2023-2026 test twice. The first version used a Payday factor and returned 12.3% per year. We then replaced it with the Volatility Ratio, which did better on the design years (Sharpe 0.67 against 0.52), but the second test returned only 9.1%. We report the second result. Because we had already seen these years once, they are no longer fully unseen.

| Test years (2023-2026) | Result |
|---|---|
| Return per year | 9.1% (SPY 19.4%, same stocks held 25.3%) |
| Largest drawdown | -11.0%, inside the 15% limit |
| Win rate | 39% of 49 trades; average win $3,846, average loss -$1,064 |
| Target of 1% a month | Average 0.76%, reached in 46% of months |

## Limits

- **It did not beat holding.** It fell less, partly because about 27% of the money stayed in cash.
- **The factor evidence is mixed.** Removing Trend, Momentum, VIX, or Volatility Ratio hurt the design backtest strongly (dropping Sharpe from 0.67 to 0.31–0.41), and Volatility Ratio was strictly monotonic in 10-day forward returns (`+0.56%`, `+0.32%`, `+0.19%`). On their own, Trend, Momentum, RSI, and VIX votes did not predict 10-day returns monotonically.
- The 1% risk is a plan, not a guarantee, though gaps were modest on the test years: the worst trade lost 1.08% of the account.
- 49 trades is a small sample, and single big winners drive a large share of the profit.
- We picked the stocks today, from memory of who was large in 2015. They all survived, so results may look too good.
- Cash earns no interest and taxes are ignored.

## Left out, and why

Short selling, options and leverage (more risk to explain), news data (hard to test fairly), and complex ML (simple ML already lost to the rules).

## AI log

- **My own ideas and decisions:** I chose the US stock universe, the rule-based voting design, the model selection (keeping the simple rules over logistic regression), the Learn Lab concept (so beginners can understand charts and votes instead of guessing blindly), and the decision to replace the calendar-based Payday factor with a stock-specific Volatility Ratio. I also chose Flask over Streamlit and pushed for honest reporting of both 2023-2026 test runs.
- **What I used AI for:** LLMs helped speed up implementation — designing the React frontend UI (with Google AI Studio / SignalLens mockup), wiring the frontend to the Flask API, writing code and checks, debugging build/deployment steps, and drafting early versions of these documents.
- **What AI got wrong:** Its first stop-loss (`2 x ATR`) was too tight and stopped out 28 of 47 design trades. Its first version broke ties by list order (always favoring Apple). The first React UI mockup used different factor thresholds and sample placeholder data instead of our real backend numbers, and the first deployment used a Python/Flask template that looked too plain for a product demo.
- **What I changed or rejected:** I widened the stop to `4 x ATR` after comparing combinations on design years, fixed tie-breaking to pick stronger momentum, aligned all frontend thresholds and data strictly to the Python backend (`config.py` / `factors.py`), rejected the logistic regression model when it underperformed the rules on design years, rejected AI's initial Indian index plan in favor of US stocks, and rejected Streamlit in favor of Flask.
