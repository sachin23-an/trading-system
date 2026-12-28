# 5-Factor Trading Decision System

Decides whether to buy, sell or stay out of 10 US stocks, using five simple votes.
It uses daily data from January 2015 to 24 December 2026. Historical data only, no real money.

Live site: https://web-production-328025e9.up.railway.app/

The `frontend/` folder is a React app served by Flask (`app.py` serves `frontend/dist/`).

## Run it

Needs Python 3.10 or newer.

```
pip install -r requirements.txt
python main.py      # full backtest, writes to results/
python app.py       # the website: open http://127.0.0.1:5000
python today.py     # latest decision for each stock, with the reason
python check.py     # checks for future data, position size and money
```

The price files are already in `data/`. To refresh them, run `python download_data.py`.
New data will change the results slightly.

## Result on unseen data (January 2023 to 24 December 2026)

| | Our system | Same 10 stocks, hold | SPY, hold |
|---|---|---|---|
| Return per year | 9.1% | 25.3% | 19.4% |
| Largest drawdown | -11.0% | -14.8% | -18.8% |
| Sharpe | 0.95 | 1.77 | 1.24 |

The system made money with smaller falls, but it earned less than simply holding.
The 2023-2026 test was run twice; see [ONE_PAGER.md](ONE_PAGER.md) for details.

![Account value](results/account_test.png)

![Profit by month](results/monthly_test.png)

All numbers are in [results/numbers.md](results/numbers.md). Every trade and its reason is in
`results/trades_test.csv`. The design, limits and AI log are in [ONE_PAGER.md](ONE_PAGER.md).

## Learn page

Dumroo builds AI for education, so the system also teaches. Pick a stock, change the five
factors, make your own guess, then see the decision, the reason for every vote and what
happened after similar days. It uses the same votes and decision engine as the backtest.

## Files

| File | Job |
|---|---|
| `config.py` | All settings |
| `data.py` | Loads and cleans prices |
| `factors.py` | The five factors |
| `engine.py` | Adds the votes and makes a decision |
| `backtest.py` | Trades day by day with costs and risk limits |
| `ml_model.py` | Logistic regression, used as a comparison |
| `factor_test.py` | Tests each factor and other settings |
| `report.py` | Results and charts |
| `main.py` | Runs the whole backtest |
| `simulator.py` | "What if?" decisions and simple explanations |
| `app.py` | The website (Flask) |
| `templates/`, `static/` | HTML pages and CSS |

Data: daily Yahoo Finance prices from the public repository
[jiaren19/market-data](https://github.com/jiaren19/market-data).
