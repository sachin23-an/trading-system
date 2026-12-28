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

**Learn page (extra):** Dumroo builds AI for education, so a beginner can change the five factors, guess first, then see the decision and the reason for each vote. It uses the same decision engine as the backtest.

## Test

Settings were chosen on 2017-2022. We compared the rules with logistic regression there, and the rules won (Sharpe 0.67 against 0.10, beating SPY's 0.63). We ran the 2023-2026 test twice. The first version used a Payday factor and returned 12.3% per year. We then replaced it with the Volatility Ratio, which did better on the design years (Sharpe 0.67 against 0.52), but the second test returned only 9.1%. We report the second result. Because we had already seen these years once, they are no longer fully unseen.

| Unseen test | Result |
|---|---|
| Return per year | 9.1% (SPY 19.4%, same stocks held 25.3%) |
| Largest drawdown | -11.0%, inside the 15% limit |
| Win rate | 39% of 49 trades; average win $3,846, average loss -$1,064 |
| Target of 1% a month | Average 0.76%, reached in 46% of months |

## Limits

- **It did not beat holding.** It fell less, partly because about 27% of the money stayed in cash.
- **The factor evidence is mixed.** Removing Trend, Momentum, VIX, or Volatility Ratio hurt the design backtest strongly (dropping Sharpe from 0.67 to 0.31–0.41), and Volatility Ratio was strictly monotonic in 10-day forward returns (`+0.56%`, `+0.32%`, `+0.19%`). On their own, Trend, Momentum, RSI, and VIX votes did not predict 10-day returns monotonically.
- The 1% risk is a plan, not a guarantee, though gaps were modest on unseen data: the worst trade lost 1.08% of the account.
- 49 trades is a small sample, and single big winners drive a large share of the profit.
- We picked the stocks today, from memory of who was large in 2015. They all survived, so results may look too good.
- Cash earns no interest and taxes are ignored.

## Left out, and why

Short selling, options and leverage (more risk to explain), news data (hard to test fairly), and complex ML (simple ML already lost to the rules).

## AI log

- **Used for:** Claude (AI) helped plan the system and wrote the code, tests and first draft of these documents.
- **What it got wrong:** its first stop (2 x ATR) was too tight, and 28 of 47 design trades ended there. Its first version also broke ties by list order, which always favoured Apple.
- **Changed:** the stop is now 4 x ATR, after trying six stop and score combinations plus a few RSI settings on design data. Ties now go to the stock with stronger momentum.
- **Learn page:** the idea came from my friends and me, because trading app charts were hard to understand. AI helped shape it and wrote the code.
- **Rejected:** AI's first plan used an Indian index fund; I chose US stocks. AI built the website in Streamlit; I had it changed to Flask, which I know. The ML model was tested and rejected because it lost to the rules.
- **My own changes:** [WRITE WHAT YOU REALLY CHECKED, CHANGED OR REJECTED]
- **Frontend and factor change:** [WHICH AI TOOL] built the React frontend and helped replace Payday with the Volatility Ratio.
