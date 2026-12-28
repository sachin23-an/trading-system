# Backtest numbers

Made by main.py. Do not edit by hand.

## Unseen test years (2023 to 2026)

| | Rules | ML | Same 10 stocks, hold | SPY, hold |
|---|---|---|---|---|
| Total return % | 41.2 | 33.4 | 145.2 | 102.2 |
| Return per year % | 9.1 | 7.5 | 25.3 | 19.4 |
| Sharpe | 0.95 | 0.95 | 1.77 | 1.24 |
| Largest drawdown % | -11.0 | -9.4 | -14.8 | -18.8 |
| Average money invested % | 73.0 | 55.0 | 100.0 | 100.0 |
| Average month % | 0.76 | 0.63 | 1.95 | 1.54 |
| Months that hit target % | 46.0 | 46.0 | 62.0 | 58.0 |
| Trades | 49 | 152 | - | - |
| Win rate % | 39.0 | 52.0 | - | - |
| Average win $ | 3846.0 | 1081.0 | - | - |
| Average loss $ | -1064.0 | -713.0 | - | - |
| Worst trade, % of account | -1.08 | -1.26 | - | - |

## Design years (2017 to 2022)

| | Rules | ML | Same 10 stocks, hold | SPY, hold |
|---|---|---|---|---|
| Total return % | 41.1 | 2.9 | 75.8 | 88.3 |
| Return per year % | 5.9 | 0.5 | 9.9 | 11.1 |
| Sharpe | 0.67 | 0.1 | 0.61 | 0.63 |
| Largest drawdown % | -12.4 | -15.4 | -29.2 | -33.7 |
| Average money invested % | 69.0 | 25.0 | 100.0 | 100.0 |
| Average month % | 0.52 | 0.06 | 0.89 | 1.0 |
| Months that hit target % | 42.0 | 17.0 | 51.0 | 58.0 |
| Trades | 62 | 106 | - | - |
| Win rate % | 40.0 | 47.0 | - | - |
| Average win $ | 3012.0 | 762.0 | - | - |
| Average loss $ | -924.0 | -629.0 | - | - |
| Worst trade, % of account | -1.43 | -1.11 | - | - |

Chosen on the design years: **Rules**

## Profit by year, Rules

| year | profit % |
|---|---|
| 2017 | 18.1 |
| 2018 | -4.2 |
| 2019 | 18.5 |
| 2020 | 2.5 |
| 2021 | 4.5 |
| 2022 | -1.8 |
| 2023 | 6.0 |
| 2024 | 24.9 |
| 2025 | -0.1 |
| 2026 | 6.7 |

## Average return over the next 10 days after each vote (%), design years

| factor | vote 1 | vote 0 | vote -1 |
|---|---|---|---|
| trend | 0.31 | - | 0.51 |
| momentum | 0.29 | 0.28 | 0.63 |
| rsi | 0.2 | 0.38 | 0.56 |
| vix | 0.21 | 0.36 | 1.58 |
| volatility | 0.56 | 0.32 | 0.19 |

## Backtest with one factor removed, design years

| test | return per year % | sharpe | largest drawdown % | trades |
|---|---|---|---|---|
| all five factors | 5.9 | 0.67 | -12.4 | 62 |
| without trend | 2.1 | 0.31 | -14.2 | 72 |
| without momentum | 2.5 | 0.36 | -13.8 | 57 |
| without rsi | 5.9 | 0.67 | -13.3 | 65 |
| without vix | 2.7 | 0.33 | -14.9 | 75 |
| without volatility | 3.1 | 0.41 | -12.6 | 64 |

## Other settings tried, design years

| stop (x ATR) | buy score | return per year % | sharpe | largest drawdown % | trades |
|---|---|---|---|---|---|
| 2 | 2 | -0.0 | 0.02 | -15.0 | 38 |
| 2 | 3 | 4.2 | 0.4 | -13.8 | 97 |
| 3 | 2 | 3.4 | 0.37 | -15.4 | 90 |
| 3 | 3 | 6.1 | 0.59 | -14.0 | 74 |
| 4 | 2 | 3.6 | 0.43 | -13.9 | 89 |
| 4 | 3 | 5.9 | 0.67 | -12.4 | 62 |

## What the ML model learned (weights, trained before 2023)

{'trend_value': 0.101, 'momentum_value': -0.161, 'rsi_value': 0.1, 'vix_value': 0.082, 'volatility_value': -0.034}
