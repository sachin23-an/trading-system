# main.py
# Runs the whole project:  python main.py

import os
import pandas as pd
import config
import data
import factors
import ml_model
import factor_test
import report
from backtest import run_backtest, buy_and_hold


def lines_to_table(lines):
    """Change a list of dictionaries into a markdown table."""
    names = list(lines[0].keys())
    text = "| " + " | ".join(names) + " |\n" + "|---" * len(names) + "|\n"
    for line in lines:
        text = text + "|"
        for name in names:
            text = text + " " + str(line[name]) + " |"
        text = text + "\n"
    return text


os.makedirs("results", exist_ok=True)

# ---------- 1. Load data and add the factors ----------
print("1. Loading data and adding factors...")
tables, market = data.load_all()
for name in tables:
    tables[name] = factors.add_all_factors(tables[name])

# ---------- 2. Design years: is each factor useful? ----------
print("2. Testing the factors on the design years...")
vote_lines = factor_test.test_votes(tables)
skip_lines = factor_test.test_without_each_factor(tables)
setting_lines = factor_test.test_settings(tables)

# ---------- 3. Design years: rules against machine learning ----------
print("3. Comparing rules and ML on the design years...")
rule_history, rule_trades = factor_test.run_rules(tables, config.DESIGN_START,
                                                  config.DESIGN_END)

# The model is trained again every year, always on older data only.
periods = []
for year in range(2017, 2023):
    periods.append((str(year) + "-01-01", str(year) + "-12-31"))
ml_tables = ml_model.add_ml_decisions(tables, periods)
ml_history, ml_trades = run_backtest(ml_tables, config.DESIGN_START, config.DESIGN_END)

rule_results = report.get_results(rule_history, rule_trades)
ml_results = report.get_results(ml_history, ml_trades)
design = {
    "Rules": rule_results,
    "ML": ml_results,
    "Same 10 stocks, hold": report.get_results(
        buy_and_hold(tables, config.DESIGN_START, config.DESIGN_END), []),
    "SPY, hold": report.get_results(
        buy_and_hold({"SPY": market}, config.DESIGN_START, config.DESIGN_END), []),
}

# We choose BEFORE looking at the unseen years. Higher Sharpe wins.
if rule_results["Sharpe"] >= ml_results["Sharpe"]:
    winner = "Rules"
else:
    winner = "ML"
print("   Winner on the design years:", winner)

# ---------- 4. Final test on the unseen years ----------
print("4. Final test on the unseen years...")
test_rule_history, test_rule_trades = factor_test.run_rules(tables, config.TEST_START,
                                                            config.TEST_END)
test_ml_tables = ml_model.add_ml_decisions(tables, [(config.TEST_START, config.TEST_END)])
test_ml_history, test_ml_trades = run_backtest(test_ml_tables, config.TEST_START,
                                               config.TEST_END)
basket_history = buy_and_hold(tables, config.TEST_START, config.TEST_END)
spy_history = buy_and_hold({"SPY": market}, config.TEST_START, config.TEST_END)

test = {
    "Rules": report.get_results(test_rule_history, test_rule_trades),
    "ML": report.get_results(test_ml_history, test_ml_trades),
    "Same 10 stocks, hold": report.get_results(basket_history, []),
    "SPY, hold": report.get_results(spy_history, []),
}

if winner == "Rules":
    final_history = test_rule_history
    final_trades = test_rule_trades
    design_history = rule_history
    design_trades = rule_trades
else:
    final_history = test_ml_history
    final_trades = test_ml_trades
    design_history = ml_history
    design_trades = ml_trades

# ---------- 5. Save everything ----------
print("5. Saving charts, trades and numbers...")
pd.DataFrame(design_trades).to_csv("results/trades_design.csv", index=False)
pd.DataFrame(final_trades).to_csv("results/trades_test.csv", index=False)

# The website reads this table for its Backtest page.
test_table = pd.DataFrame(test)
test_table.index.name = "Unseen test years"
test_table.to_csv("results/test_results.csv")

report.draw_account_chart({winner + " system": final_history,
                           "Same 10 stocks, hold": basket_history,
                           "SPY, hold": spy_history},
                          "Unseen test: $100,000 from January 2023",
                          "results/account_test.png")
report.draw_monthly_chart(final_history, "Unseen test: profit by month",
                          "results/monthly_test.png")

year_lines = []
for part in [design_history, final_history]:
    years = report.get_yearly_returns(part)
    for date in years.index:
        year_lines.append({"year": date.year, "profit %": round(100 * years[date], 1)})

text = "# Backtest numbers\n\nMade by main.py. Do not edit by hand.\n"
text = text + "\n## Unseen test years (2023 to 2026)\n\n" + report.make_table(test)
text = text + "\n## Design years (2017 to 2022)\n\n" + report.make_table(design)
text = text + "\nChosen on the design years: **" + winner + "**\n"
text = text + "\n## Profit by year, " + winner + "\n\n" + lines_to_table(year_lines)
text = text + "\n## Average return over the next 10 days after each vote (%), design years\n\n"
text = text + lines_to_table(vote_lines)
text = text + "\n## Backtest with one factor removed, design years\n\n" + lines_to_table(skip_lines)
text = text + "\n## Other settings tried, design years\n\n" + lines_to_table(setting_lines)
text = text + "\n## What the ML model learned (weights, trained before 2023)\n\n"
text = text + str(ml_model.get_weights(tables, config.TEST_START)) + "\n"

with open("results/numbers.md", "w") as file:
    file.write(text)

print("Done. Open results/numbers.md")
