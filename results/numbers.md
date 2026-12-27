# Backtest numbers

Made by main.py. Do not edit by hand.

## Unseen test years (2023 to 2026)

| | Rules | ML | Same 10 stocks, hold | SPY, hold |
|---|---|---|---|---|
| Total return % | 58.8 | 32.6 | 145.2 | 102.2 |
| Return per year % | 12.3 | 7.4 | 25.3 | 19.4 |
| Sharpe | 1.25 | 0.93 | 1.77 | 1.24 |
| Largest drawdown % | -10.9 | -11.1 | -14.8 | -18.8 |
| Average money invested % | 75.0 | 55.0 | 100.0 | 100.0 |
| Average month % | 1.01 | 0.61 | 1.95 | 1.54 |
| Months that hit target % | 48.0 | 42.0 | 62.0 | 58.0 |
| Trades | 45 | 149 | - | - |
| Win rate % | 44.0 | 45.0 | - | - |
| Average win $ | 4239.0 | 1291.0 | - | - |
| Average loss $ | -1039.0 | -657.0 | - | - |
| Worst trade, % of account | -1.41 | -1.39 | - | - |

## Design years (2017 to 2022)

| | Rules | ML | Same 10 stocks, hold | SPY, hold |
|---|---|---|---|---|
| Total return % | 30.2 | -1.8 | 75.8 | 88.3 |
| Return per year % | 4.5 | -0.3 | 9.9 | 11.1 |
| Sharpe | 0.52 | -0.0 | 0.61 | 0.63 |
| Largest drawdown % | -13.3 | -17.5 | -29.2 | -33.7 |
| Average money invested % | 67.0 | 26.0 | 100.0 | 100.0 |
| Average month % | 0.41 | -0.0 | 0.89 | 1.0 |
| Months that hit target % | 39.0 | 17.0 | 51.0 | 58.0 |
| Trades | 71 | 102 | - | - |
| Win rate % | 37.0 | 43.0 | - | - |
| Average win $ | 2664.0 | 855.0 | - | - |
| Average loss $ | -867.0 | -679.0 | - | - |
| Worst trade, % of account | -1.36 | -1.67 | - | - |

Chosen on the design years: **Rules**

## Profit by year, Rules

| year | profit % |
|---|---|
| 2017 | 17.8 |
| 2018 | -4.8 |
| 2019 | 16.4 |
| 2020 | -3.1 |
| 2021 | 4.1 |
| 2022 | -1.1 |
| 2023 | 12.0 |
| 2024 | 27.2 |
| 2025 | 1.9 |
| 2026 | 9.4 |

## Average return over the next 10 days after each vote (%), design years

| factor | vote 1 | vote 0 | vote -1 |
|---|---|---|---|
| trend | 0.31 | - | 0.51 |
| momentum | 0.29 | 0.28 | 0.63 |
| rsi | 0.2 | 0.38 | 0.56 |
| vix | 0.21 | 0.36 | 1.58 |
| payday | 0.45 | 0.34 | - |

## Backtest with one factor removed, design years

| test | return per year % | sharpe | largest drawdown % | trades |
|---|---|---|---|---|
| all five factors | 4.5 | 0.52 | -13.3 | 71 |
| without trend | 2.8 | 0.39 | -11.6 | 67 |
| without momentum | 2.1 | 0.32 | -11.3 | 53 |
| without rsi | 3.8 | 0.48 | -12.0 | 69 |
| without vix | 0.2 | 0.06 | -15.5 | 45 |
| without payday | 3.1 | 0.41 | -12.6 | 64 |

## Other settings tried, design years

| stop (x ATR) | buy score | return per year % | sharpe | largest drawdown % | trades |
|---|---|---|---|---|---|
| 2 | 2 | 0.7 | 0.14 | -15.0 | 40 |
| 2 | 3 | 2.4 | 0.32 | -16.2 | 44 |
| 3 | 2 | 0.7 | 0.15 | -15.3 | 37 |
| 3 | 3 | 3.6 | 0.38 | -14.8 | 86 |
| 4 | 2 | 4.8 | 0.54 | -14.9 | 90 |
| 4 | 3 | 4.5 | 0.52 | -13.3 | 71 |

## What the ML model learned (weights, trained before 2023)

{'trend_value': 0.098, 'momentum_value': -0.156, 'rsi_value': 0.103, 'vix_value': 0.074, 'payday_value': 0.007}
