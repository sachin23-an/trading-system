# simulator.py
# "What if?" tools for the Learn page.
# It uses the same votes and the same decision engine as the backtest.

import pandas as pd
import config
from factors import add_votes
from engine import add_rule_decisions
from ml_model import add_answer


def simulate(trend, momentum, rsi, vix, volatility):
    """Make a decision for an imaginary day. trend and momentum: 0.05 means 5%."""
    one_day = pd.DataFrame([{
        "trend_value": trend,
        "momentum_value": momentum,
        "rsi_value": rsi,
        "vix_value": vix,
        "volatility_value": volatility,
    }])
    one_day = add_votes(one_day)

    # A newly added factor has no slider yet, so it votes 0 here.
    for factor in config.FACTORS:
        if factor not in one_day.columns:
            one_day[factor] = 0

    one_day = add_rule_decisions(one_day)
    return one_day.iloc[0]


def explain_vote(factor, day):
    """Explain one vote in words a beginner can understand."""
    vote = day[factor]

    if factor == "trend":
        size = str(abs(round(100 * day["trend_value"], 1))) + "%"
        if vote == 1:
            return "The price is " + size + " above its 200-day average: a long-term uptrend."
        elif vote == -1:
            return "The price is " + size + " below its 200-day average: a long-term downtrend."
        return "The price is exactly at its 200-day average."

    if factor == "momentum":
        size = str(round(100 * day["momentum_value"], 1)) + "%"
        if vote == 1:
            return "The price changed by " + size + " in 3 months: it is gaining strength."
        elif vote == -1:
            return "The price changed by " + size + " in 3 months: it is losing strength."
        return "The price changed by only " + size + " in 3 months: no clear direction."

    if factor == "rsi":
        size = str(round(day["rsi_value"]))
        if vote == 1:
            return "RSI is " + size + ": the price fell fast, so it may be cheap."
        elif vote == -1:
            return "RSI is " + size + ": the price rose very fast, so it may be expensive."
        return "RSI is " + size + ": neither too cheap nor too expensive."

    if factor == "vix":
        size = str(round(day["vix_value"], 1))
        if vote == 1:
            return "VIX is " + size + ": the market is calm."
        elif vote == -1:
            return "VIX is " + size + ": the market is scared."
        return "VIX is " + size + ": the market is a little nervous."

    if factor == "volatility":
        ratio = str(round(day["volatility_value"], 2)) + "x"
        if vote == 1:
            return "Recent swings are " + ratio + " of normal: calmer than usual, which supports steady trends."
        elif vote == -1:
            return "Recent swings are " + ratio + " of normal: unusually turbulent, so stock-specific risk is high."
        return "Recent swings are " + ratio + " of normal: behaving within its usual volatility range."

    return ""       # a new factor has no explanation yet


def explain_decision(day):
    """Explain how the total score became a decision."""
    score = str(day["score"])
    if day["decision"] == "BUY":
        return "The total is " + score + ". We need " + str(config.BUY_SCORE) + " or more to buy."
    elif day["decision"] == "SELL":
        return ("The total is " + score + ". At " + str(config.SELL_SCORE)
                + " or less we sell. If we do not own the stock, we stay out.")
    return ("The total is " + score + ". That is not enough to buy and not bad enough to sell. "
            + "We keep the stock if we own it, or stay out if we do not.")


def find_similar_days(tables, day):
    """Find past days with the same five votes and see what happened 10 days later.
    Uses only the design years, like all our other experiments."""
    parts = []
    for name in tables:
        table = add_answer(tables[name])
        table = table[(table["date"] >= config.DESIGN_START)
                      & (table["answer_date"] <= config.DESIGN_END)]
        parts.append(table)
    everything = pd.concat(parts)

    similar = everything
    for factor in config.FACTORS:
        similar = similar[similar[factor] == day[factor]]

    result = {"count": len(similar),
              "normal_return": round(100 * everything["future_return"].mean(), 2),
              "normal_up": round(100 * everything["went_up"].mean())}
    if len(similar) > 0:
        result["average_return"] = round(100 * similar["future_return"].mean(), 2)
        result["went_up"] = round(100 * similar["went_up"].mean())
    return result
