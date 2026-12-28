# check.py
# Tests that the system does not cheat and that the money adds up.
# Run:  python check.py

import config
import data
import factors
import ml_model
import simulator
from engine import add_rule_decisions
from backtest import run_backtest, calculate_shares

tables, market = data.load_all()

# Test 1: no looking into the future.
# If we cut off all later data, the old decision must stay the same.
for name in config.STOCKS:
    full = add_rule_decisions(factors.add_all_factors(tables[name].copy()))
    for day in [300, 900, 1500, 2100, 2700]:
        short = add_rule_decisions(factors.add_all_factors(tables[name].iloc[:day + 1].copy()))
        assert short["reason"].iloc[-1] == full["reason"].iloc[day]
        assert abs(short["atr"].iloc[-1] - full["atr"].iloc[day]) < 0.000001
print("Test 1 passed: decisions never use future data")

# Test 2: start money + all profits = final money.
decided = {}
for name in config.STOCKS:
    decided[name] = add_rule_decisions(factors.add_all_factors(tables[name].copy()))
history, trades = run_backtest(decided, config.DESIGN_START, config.DESIGN_END)
total_profit = 0
for trade in trades:
    total_profit = total_profit + trade["profit"]
difference = config.START_MONEY + total_profit - history[-1]["account"]
assert abs(difference) < 1      # only small rounding is allowed
print("Test 2 passed: the money adds up")

# Test 3: position size. Account 100,000, price 100, stop 95.
# Risk rule: 1000 / 5 = 200 shares. Size rule: 20,000 / 100 = 200 shares.
assert calculate_shares(100000, 100000, 100, 95) == 200
# Stop 90: risk rule says 1000 / 10 = 100 shares.
assert calculate_shares(100000, 100000, 100, 90) == 100
print("Test 3 passed: position size is correct")

# Test 4: a trade is never bought on the day of its decision.
for trade in trades:
    table = decided[trade["stock"]]
    place = table.index[table["date"] == trade["buy_date"]][0]
    assert table["decision"].iloc[place - 1] == "BUY"
    assert abs(table["open"].iloc[place] - trade["buy_price"]) < 0.01
print("Test 4 passed: we always buy at the next day's open")

# Test 5: ML training answers were all known before the training date.
answers = ml_model.add_answer(tables["AAPL"])
used = answers[answers["answer_date"] < config.TEST_START]
assert used["date"].max() < used["answer_date"].max()
assert str(used["answer_date"].max().date()) < config.TEST_START
print("Test 5 passed: ML does not train on the test years")

# Test 6: the Learn page gives the same answer as the backtest.
for name in config.STOCKS:
    for place in [300, 900, 1500, 2100, 2700, 3000]:
        row = decided[name].iloc[place]
        day = simulator.simulate(row["trend_value"], row["momentum_value"], row["rsi_value"],
                                 row["vix_value"], row["volatility_value"])
        assert day["decision"] == row["decision"]
        assert day["reason"] == row["reason"]
print("Test 6 passed: the Learn page follows the same rules as the backtest")
