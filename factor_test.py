# factor_test.py
# Checks if each factor helped, and tries other settings.
# Everything here uses ONLY the design years, never the unseen test years.

import pandas as pd
import config
from engine import add_rule_decisions
from backtest import run_backtest
from ml_model import add_answer
from report import get_results


def run_rules(tables, start, end, skip_factor=None):
    """Make rule decisions for every stock, then backtest them."""
    decided = {}
    for name in tables:
        decided[name] = add_rule_decisions(tables[name], skip_factor)
    return run_backtest(decided, start, end)


def test_votes(tables):
    """After a +1 vote, did prices really rise more than after a -1 vote?"""
    parts = []
    for name in tables:
        parts.append(add_answer(tables[name]))
    everything = pd.concat(parts)
    everything = everything[(everything["date"] >= config.DESIGN_START)
                            & (everything["answer_date"] <= config.DESIGN_END)]

    lines = []
    for factor in config.FACTORS:
        line = {"factor": factor}
        for vote in [1, 0, -1]:
            rows = everything[everything[factor] == vote]
            if len(rows) > 0:
                line["vote " + str(vote)] = round(100 * rows["future_return"].mean(), 2)
            else:
                line["vote " + str(vote)] = "-"
        lines.append(line)
    return lines


def test_without_each_factor(tables):
    """Run the full backtest again with one factor removed each time."""
    lines = []
    for skip in [None] + config.FACTORS:
        history, trades = run_rules(tables, config.DESIGN_START, config.DESIGN_END, skip)
        results = get_results(history, trades)
        if skip is None:
            name = "all five factors"
        else:
            name = "without " + skip
        lines.append({"test": name, "return per year %": results["Return per year %"],
                      "sharpe": results["Sharpe"],
                      "largest drawdown %": results["Largest drawdown %"],
                      "trades": results["Trades"]})
    return lines


def test_settings(tables):
    """Try different stop distances and buy scores."""
    old_stop = config.STOP_ATR
    old_score = config.BUY_SCORE
    lines = []
    for stop in [2, 3, 4]:
        for score in [2, 3]:
            config.STOP_ATR = stop
            config.BUY_SCORE = score
            history, trades = run_rules(tables, config.DESIGN_START, config.DESIGN_END)
            results = get_results(history, trades)
            lines.append({"stop (x ATR)": stop, "buy score": score,
                          "return per year %": results["Return per year %"],
                          "sharpe": results["Sharpe"],
                          "largest drawdown %": results["Largest drawdown %"],
                          "trades": results["Trades"]})
    # Put the real settings back.
    config.STOP_ATR = old_stop
    config.BUY_SCORE = old_score
    return lines
