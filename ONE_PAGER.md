# One page: design, limits and AI log

## Design

Ten large US stocks from different sectors. After each close, five factors vote +1, 0 or -1.
**A total of 3 or more means buy, -1 or less means sell, anything else means wait.** Trades happen at the next open.

| Factor | Why we chose it | Sharpe without it (0.52 with all five) |
|---|---|---|
| Trend: 200-day average | Avoid long falls | 0.39 |
| Momentum: 3 months | Strength often continues | 0.32 |
| RSI: 14 days | Avoid buying after a fast rise | 0.48 |
| VIX | Avoid scared markets | 0.06 |
| Payday (our own) | US salaries and 401(k) money often arrive mid-month and at month end | 0.41 |

The payday idea is our version of the known "turn-of-month" effect.

**Risk:** plan to lose 1% per trade, stop 4 x ATR below entry, at most 5 stocks and 20% in each. Sell everything and stop after a 15% drawdown. Each buy and sell costs 0.10%.

**Learn page (extra):** Dumroo builds AI for education, so a beginner can change the five factors, guess first, then see the decision and the reason for each vote. It uses the same decision engine as the backtest.

## Test

Settings were chosen on 2017-2022. We compared the rules with logistic regression there, and the rules won (Sharpe 0.52 against 0.00). Only then did we run 2023-2026.

| Unseen test | Result |
|---|---|
| Return per year | 12.3% (SPY 19.4%, same stocks held 25.3%) |
| Largest drawdown | -10.9%, inside the 15% limit |
| Win rate | 44% of 45 trades; average win $4,239, average loss $1,039 |
| Target of 1% a month | Average 1.01%, but reached in only 48% of months |

## Limits

- **It did not beat holding.** It fell less, partly because about 25% of the money stayed in cash.
- **The factor evidence is mixed.** Removing any factor made the design backtest worse, but on their own the trend, momentum, RSI and VIX votes did not predict 10-day returns. Prices often rose more after a -1 vote.
- The 1% risk is a plan, not a guarantee. Costs and price gaps made 12 of 45 trades lose more; the worst lost 1.41%.
- 45 trades is a small sample, and GE alone made over a third of the profit.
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
- **My own changes:** [WRITE HERE what you personally checked, changed or rejected]
