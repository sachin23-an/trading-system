# ml_model.py
# A second way to decide: logistic regression using the same five factors.
# Question for the model: will this stock be higher 10 trading days from now?

import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
import config

INPUTS = ["trend_value", "momentum_value", "rsi_value", "vix_value", "volatility_value"]


def add_answer(table):
    """Add the correct answer (went_up) for training. This looks into the future,
    so it is ONLY used for training on old data, never for making a decision."""
    table = table.copy()
    days = config.ML_DAYS_AHEAD
    # We could buy tomorrow at the open, so we measure from tomorrow's open.
    buy_price = table["open"].shift(-1)
    later_price = table["open"].shift(-1 - days)
    table["future_return"] = later_price / buy_price - 1
    table["went_up"] = 0
    table.loc[table["future_return"] > 0, "went_up"] = 1
    table["answer_date"] = table["date"].shift(-1 - days)
    return table


def train_model(tables, before_date):
    """Train only on rows whose answer was already known before before_date."""
    parts = []
    for name in tables:
        table = add_answer(tables[name])
        table = table[table["answer_date"] < before_date]
        table = table.dropna(subset=INPUTS + ["future_return"])
        parts.append(table)
    training = pd.concat(parts)

    scaler = StandardScaler()          # puts all inputs on the same scale
    x = scaler.fit_transform(training[INPUTS])
    model = LogisticRegression()
    model.fit(x, training["went_up"])

    normal_chance = training["went_up"].mean()
    return model, scaler, normal_chance


def add_ml_decisions(tables, periods):
    """periods is a list of (start, end). A fresh model is trained before each one."""
    results = {}
    for name in tables:
        results[name] = []

    for period in periods:
        start = period[0]
        end = period[1]
        model, scaler, normal_chance = train_model(tables, start)

        for name in tables:
            table = tables[name]
            table = table[(table["date"] >= start) & (table["date"] <= end)].copy()
            x = scaler.transform(table[INPUTS])
            chance = model.predict_proba(x)[:, 1]     # column 1 = chance of going up

            table["score"] = chance
            table["decision"] = "WAIT"
            table.loc[chance > normal_chance + config.ML_MARGIN, "decision"] = "BUY"
            table.loc[chance < normal_chance - config.ML_MARGIN, "decision"] = "SELL"

            reasons = []
            for value in chance:
                reasons.append("ML chance of rising " + str(round(100 * value, 1))
                               + "%, normal " + str(round(100 * normal_chance, 1)) + "%")
            table["reason"] = reasons
            results[name].append(table)

    for name in results:
        results[name] = pd.concat(results[name]).reset_index(drop=True)
    return results


def get_weights(tables, before_date):
    """Show what the model learned: one weight per factor."""
    model, scaler, normal_chance = train_model(tables, before_date)
    weights = {}
    for i in range(len(INPUTS)):
        weights[INPUTS[i]] = round(float(model.coef_[0][i]), 3)
    return weights
