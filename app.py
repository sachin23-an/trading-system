# app.py
# The website for our project. Run:  python app.py
# Then open http://127.0.0.1:5000 in the browser.

import io
import pandas as pd
from flask import Flask, render_template, request, send_file, send_from_directory
from matplotlib.figure import Figure
import config
import data
import factors
import simulator
from engine import add_rule_decisions

app = Flask(__name__)

NAMES = {"trend": "Trend", "momentum": "Momentum", "rsi": "RSI",
         "vix": "VIX (market fear)", "payday": "Payday"}

FIRST_DAY = "2016-01-04"        # the factors need earlier days first


def load_tables():
    """Load every stock and add its factors and decisions."""
    tables, market = data.load_all()
    for name in tables:
        table = factors.add_all_factors(tables[name])
        tables[name] = add_rule_decisions(table)
    return tables


# This runs once, when the website starts. All pages use the same tables.
tables = load_tables()
LAST_DAY = str(tables[config.STOCKS[0]]["date"].iloc[-1].date())


# ---------- Small helper functions ----------

def get_stock(text):
    """Use the stock from the page, or the first one if it is not in our list."""
    if text in config.STOCKS:
        return text
    return config.STOCKS[0]


def get_past(stock, date_text):
    """All rows up to the chosen day. If the market was closed on that day,
    the last row is the open day before it."""
    date = pd.to_datetime(date_text, errors="coerce")     # bad text becomes "no date"
    if pd.isna(date) or date > pd.Timestamp(LAST_DAY):
        date = pd.Timestamp(LAST_DAY)
    if date < pd.Timestamp(FIRST_DAY):
        date = pd.Timestamp(FIRST_DAY)

    table = tables[stock]
    return table[table["date"] <= date]


def get_number(name, normal, lowest, highest):
    """Read one slider and keep it inside its limits."""
    number = request.form.get(name, default=normal, type=float)
    if number != number:              # only "not a number" is different from itself
        number = normal
    return min(max(number, lowest), highest)


def vote_text(vote):
    """Write a vote as +1, 0 or -1."""
    if vote > 0:
        return "+" + str(int(vote))
    return str(int(vote))


# ---------- Page 1: latest decisions ----------

@app.route("/")
def decisions():
    lines = []
    for name in config.STOCKS:
        last = tables[name].iloc[-1]
        lines.append({"stock": name, "decision": last["decision"], "reason": last["reason"]})
    return render_template("decisions.html", lines=lines, date=LAST_DAY)


# ---------- Page 2: backtest ----------

@app.route("/backtest")
def backtest():
    results = pd.read_csv("results/test_results.csv")
    columns = list(results.columns)
    lines = results.fillna("-").values.tolist()
    return render_template("backtest.html", columns=columns, lines=lines)


@app.route("/results/<filename>")
def result_file(filename):
    """Lets the page show the charts from the results folder."""
    return send_from_directory("results", filename)


# ---------- Page 3: learn ----------

@app.route("/learn", methods=["GET", "POST"])
def learn():
    stock = get_stock(request.values.get("stock"))
    past = get_past(stock, request.values.get("date"))
    real_day = past.iloc[-1]

    # The sliders start at the real values of that day.
    values = {
        "trend": round(100 * real_day["trend_value"], 1),
        "momentum": round(100 * real_day["momentum_value"], 1),
        "rsi": round(real_day["rsi_value"], 1),
        "vix": round(real_day["vix_value"], 1),
        "payday": int(real_day["payday_value"]),
    }
    answer = None
    message = ""
    guess = ""

    # POST means the learner pressed "Show the answer".
    if request.method == "POST":
        values["trend"] = get_number("trend", values["trend"], -50, 50)
        values["momentum"] = get_number("momentum", values["momentum"], -50, 50)
        values["rsi"] = get_number("rsi", values["rsi"], 0, 100)
        values["vix"] = get_number("vix", values["vix"], 9, 85)
        if request.form.get("payday"):
            values["payday"] = 1
        else:
            values["payday"] = 0

        guess = request.form.get("guess", "")
        if guess in ["BUY", "SELL", "WAIT"]:
            answer = make_answer(values, real_day, guess)
        else:
            message = "Choose BUY, SELL or WAIT first."

    return render_template("learn.html", stocks=config.STOCKS, stock=stock,
                           date=str(real_day["date"].date()), first_day=FIRST_DAY,
                           last_day=LAST_DAY, values=values, guess=guess,
                           answer=answer, message=message)


def make_answer(values, real_day, guess):
    """Everything the Learn page shows after the learner's guess."""
    day = simulator.simulate(values["trend"] / 100, values["momentum"] / 100,
                             values["rsi"], values["vix"], values["payday"])

    votes = []
    changes = []
    for factor in config.FACTORS:
        name = NAMES.get(factor, factor)
        votes.append({"name": name, "vote": vote_text(day[factor]),
                      "meaning": simulator.explain_vote(factor, day)})
        if day[factor] != real_day[factor]:
            changes.append(name + " went from " + vote_text(real_day[factor])
                           + " to " + vote_text(day[factor]))

    return {
        "decision": day["decision"],
        "correct": guess == day["decision"],
        "why": simulator.explain_decision(day),
        "votes": votes,
        "changes": changes,
        "real_decision": real_day["decision"],
        "similar": simulator.find_similar_days(tables, day),
    }


@app.route("/chart")
def chart():
    """Draw the price chart for one stock and send it as a picture."""
    stock = get_stock(request.args.get("stock"))
    past = get_past(stock, request.args.get("date"))
    average = past["close"].rolling(config.TREND_DAYS).mean()

    figure = Figure(figsize=(10, 3.2))
    part = figure.subplots()
    part.plot(past["date"].tail(252), past["close"].tail(252), color="#257de0",
              linewidth=2, label="Price")
    part.plot(past["date"].tail(252), average.tail(252), color="#f47230",
              linewidth=2, label="200-day average")
    part.set_ylabel("Price ($)")
    part.legend(frameon=False)
    part.grid(axis="y", color="#e7e7e7", linewidth=0.8)
    part.spines[["top", "right"]].set_visible(False)
    figure.tight_layout()

    picture = io.BytesIO()          # a file kept in memory instead of on the disk
    figure.savefig(picture, format="png", dpi=130)
    picture.seek(0)                 # go back to the start before sending it
    return send_file(picture, mimetype="image/png")


if __name__ == "__main__":
    app.run()
