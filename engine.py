# engine.py
# Turns the five votes into one decision: BUY, SELL or WAIT.
# WAIT means: keep the stock if we own it, stay out if we do not.

import config


def make_reason(row, score):
    """Write the reason for a decision in plain text."""
    text = ""
    for factor in config.FACTORS:
        vote = int(row[factor])
        if vote > 0:
            text = text + factor + " +" + str(vote) + ", "
        else:
            text = text + factor + " " + str(vote) + ", "
    return text + "total " + str(score)


def add_rule_decisions(table, skip_factor=None):
    """Add score, decision and reason. skip_factor lets us test without one factor."""
    scores = []
    decisions = []
    reasons = []

    for row in table.to_dict("records"):
        score = 0
        for factor in config.FACTORS:
            if factor != skip_factor:
                score = score + row[factor] * config.WEIGHTS[factor]

        if score >= config.BUY_SCORE:
            decision = "BUY"
        elif score <= config.SELL_SCORE:
            decision = "SELL"
        else:
            decision = "WAIT"

        scores.append(score)
        decisions.append(decision)
        reasons.append(make_reason(row, score))

    table = table.copy()
    table["score"] = scores
    table["decision"] = decisions
    table["reason"] = reasons
    return table
