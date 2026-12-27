# app.py
# The website for our project. Run:  python app.py
# Then open http://127.0.0.1:5000 in the browser.

import io
import json
import pandas as pd
from flask import Flask, render_template, request, send_file, send_from_directory
from matplotlib.figure import Figure
import config
import data
import factors
import simulator
import report
from engine import add_rule_decisions
from backtest import run_backtest, buy_and_hold

app = Flask(__name__)

NAMES = {
    "trend": "Trend",
    "momentum": "Momentum",
    "rsi": "RSI",
    "vix": "VIX (market fear)",
    "payday": "Payday",
}

SHORT_LABELS = {
    "trend": "Trend",
    "momentum": "Mom",
    "rsi": "RSI",
    "vix": "VIX",
    "payday": "Pay",
}

STOCK_INFO = {
    "AAPL": ("Apple Inc.", "Technology"),
    "XOM": ("Exxon Mobil", "Energy"),
    "BRK-B": ("Berkshire Hathaway", "Financials"),
    "JNJ": ("Johnson & Johnson", "Healthcare"),
    "WMT": ("Walmart", "Consumer Staples"),
    "GE": ("GE Aerospace", "Industrials"),
    "DIS": ("Walt Disney", "Communication"),
    "VZ": ("Verizon", "Telecom"),
    "DUK": ("Duke Energy", "Utilities"),
    "ECL": ("Ecolab", "Materials"),
}

FIRST_DAY = "2016-01-04"        # the factors need earlier days first


def load_tables():
    """Load every stock and add its factors and decisions."""
    loaded, loaded_market = data.load_all()
    for name in loaded:
        table = factors.add_all_factors(loaded[name])
        loaded[name] = add_rule_decisions(table)
    return loaded, loaded_market


def vote_text(vote):
    """Write a vote as +1, 0 or -1."""
    if vote > 0:
        return "+" + str(int(vote))
    return str(int(vote))


def format_factor_value(factor, row):
    """Short human-readable metric value for display badges."""
    if factor == "trend":
        return f"{row['trend_value'] * 100:+.1f}%"
    if factor == "momentum":
        return f"{row['momentum_value'] * 100:+.1f}%"
    if factor == "rsi":
        return f"{row['rsi_value']:.0f}"
    if factor == "vix":
        return f"{row['vix_value']:.1f}"
    if factor == "payday":
        return "Window" if int(row["payday_value"]) == 1 else "Off"
    return ""


def parse_ablation_from_numbers():
    """Read the real factor-removal table from results/numbers.md."""
    rows = []
    try:
        with open("results/numbers.md", "r", encoding="utf-8") as f:
            lines = f.readlines()
        in_section = False
        for line in lines:
            stripped = line.strip()
            if stripped.startswith("## Backtest with one factor removed"):
                in_section = True
                continue
            if in_section and stripped.startswith("## "):
                break
            if in_section and stripped.startswith("|") and not stripped.startswith("|---"):
                parts = [p.strip() for p in stripped.strip("|").split("|")]
                if len(parts) == 5 and parts[0].lower() != "test":
                    rows.append({
                        "test": parts[0],
                        "cagr": float(parts[1]),
                        "sharpe": float(parts[2]),
                        "drawdown": float(parts[3]),
                        "trades": int(parts[4]),
                    })
    except Exception:
        pass
    return rows


def build_backtest_cache(loaded_tables, loaded_market):
    """Precompute real equity curves, drawdowns, monthly/yearly returns, and trades."""
    design_hist, _ = run_backtest(loaded_tables, config.DESIGN_START, config.DESIGN_END)
    test_hist, _ = run_backtest(loaded_tables, config.TEST_START, config.TEST_END)
    basket_hist = buy_and_hold(loaded_tables, config.TEST_START, config.TEST_END)
    spy_hist = buy_and_hold({"SPY": loaded_market}, config.TEST_START, config.TEST_END)

    def to_series(history):
        df = pd.DataFrame(history)
        df["dd"] = 100 * (df["account"] / df["account"].cummax() - 1)
        return df

    df_rules = to_series(test_hist)
    df_basket = to_series(basket_hist)
    df_spy = to_series(spy_hist)

    # Sample every 3rd trading day plus the final day for smooth, fast client charts.
    idx = list(range(0, len(df_rules), 3))
    if idx[-1] != len(df_rules) - 1:
        idx.append(len(df_rules) - 1)

    labels = [str(df_rules["date"].iloc[i].date()) for i in idx]
    rules_eq = [round(float(df_rules["account"].iloc[i]), 0) for i in idx]
    basket_eq = [round(float(df_basket["account"].iloc[i]), 0) for i in idx]
    spy_eq = [round(float(df_spy["account"].iloc[i]), 0) for i in idx]

    rules_dd = [round(float(df_rules["dd"].iloc[i]), 2) for i in idx]
    basket_dd = [round(float(df_basket["dd"].iloc[i]), 2) for i in idx]
    spy_dd = [round(float(df_spy["dd"].iloc[i]), 2) for i in idx]

    monthly = 100 * report.get_monthly_returns(test_hist)
    monthly_labels = [d.strftime("%b %y") for d in monthly.index]
    monthly_values = [round(float(v), 2) for v in monthly.values]

    yearly_labels = []
    yearly_values = []
    for part in [design_hist, test_hist]:
        yrs = report.get_yearly_returns(part)
        for d in yrs.index:
            yearly_labels.append(str(d.year))
            yearly_values.append(round(float(100 * yrs[d]), 1))

    trades_df = pd.read_csv("results/trades_test.csv")
    trades_df = trades_df.sort_values("sell_date", ascending=False)
    trades = []
    for row in trades_df.to_dict("records"):
        trades.append({
            "stock": row["stock"],
            "buy_date": row["buy_date"],
            "buy_price": f"{float(row['buy_price']):.2f}",
            "sell_date": row["sell_date"],
            "sell_price": f"{float(row['sell_price']):.2f}",
            "shares": int(row["shares"]),
            "profit": float(row["profit"]),
            "profit_pct": float(row["profit_percent"]),
            "account_pct": float(row["loss_of_account"]),
            "sell_reason": row["sell_reason"],
            "buy_reason": row["buy_reason"],
        })

    results_df = pd.read_csv("results/test_results.csv")
    columns = list(results_df.columns)
    metric_rows = results_df.fillna("-").values.tolist()

    # Pull headline KPIs directly from test_results.csv
    kpi_map = {str(r[0]): r for r in metric_rows}

    def val(metric, col_idx=1):
        row = kpi_map.get(metric)
        return row[col_idx] if row is not None else "-"

    kpis = {
        "cagr": val("Return per year %", 1),
        "cagr_spy": val("Return per year %", 4),
        "cagr_basket": val("Return per year %", 3),
        "total_return": val("Total return %", 1),
        "sharpe": val("Sharpe", 1),
        "sharpe_spy": val("Sharpe", 4),
        "max_dd": val("Largest drawdown %", 1),
        "max_dd_spy": val("Largest drawdown %", 4),
        "win_rate": val("Win rate %", 1),
        "trades_count": int(float(val("Trades", 1))) if val("Trades", 1) != "-" else 0,
        "invested": val("Average money invested %", 1),
        "target_months": val("Months that hit target %", 1),
        "avg_month": val("Average month %", 1),
        "avg_win": val("Average win $", 1),
        "avg_loss": val("Average loss $", 1),
        "worst_trade": val("Worst trade, % of account", 1),
    }

    charts = {
        "labels": labels,
        "equity": {
            "rules": rules_eq,
            "basket": basket_eq,
            "spy": spy_eq,
        },
        "drawdown": {
            "rules": rules_dd,
            "basket": basket_dd,
            "spy": spy_dd,
        },
        "monthly": {
            "labels": monthly_labels,
            "values": monthly_values,
            "target": round(100 * config.MONTHLY_TARGET, 1),
        },
        "yearly": {
            "labels": yearly_labels,
            "values": yearly_values,
        },
    }

    return {
        "columns": columns,
        "metric_rows": metric_rows,
        "kpis": kpis,
        "trades": trades,
        "ablation": parse_ablation_from_numbers(),
        "charts_json": json.dumps(charts),
    }


# This runs once, when the website starts. All pages use the same tables.
tables, market = load_tables()
LAST_DAY = str(tables[config.STOCKS[0]]["date"].iloc[-1].date())
BACKTEST_CACHE = build_backtest_cache(tables, market)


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


# ---------- Page 1: latest decisions ----------

@app.route("/")
def decisions():
    lines = []
    counts = {"BUY": 0, "WAIT": 0, "SELL": 0}

    for name in config.STOCKS:
        df = tables[name]
        last = df.iloc[-1]
        prev = df.iloc[-2]
        company, sector = STOCK_INFO.get(name, (name, "Equity"))
        close = float(last["close"])
        prev_close = float(prev["close"])
        change_pct = 100 * (close / prev_close - 1) if prev_close else 0.0
        atr = float(last["atr"])
        stop_est = max(0.0, close - config.STOP_ATR * atr)

        decision = last["decision"]
        counts[decision] = counts.get(decision, 0) + 1

        vote_chips = []
        for factor in config.FACTORS:
            v = int(last[factor])
            vote_chips.append({
                "key": factor,
                "label": SHORT_LABELS.get(factor, factor.title()),
                "name": NAMES.get(factor, factor),
                "vote": v,
                "vote_text": vote_text(v),
                "value_text": format_factor_value(factor, last),
            })

        score = int(last["score"])
        lines.append({
            "stock": name,
            "company": company,
            "sector": sector,
            "close": close,
            "change_pct": change_pct,
            "stop_est": stop_est,
            "decision": decision,
            "score": score,
            "score_pct": int((score + 5) / 10 * 100),
            "reason": last["reason"],
            "votes": vote_chips,
        })

    sample_last = tables[config.STOCKS[0]].iloc[-1]
    vix_now = float(sample_last["vix_value"])
    if vix_now < config.VIX_CALM:
        vix_label = "Calm"
    elif vix_now > config.VIX_FEAR:
        vix_label = "Fear"
    else:
        vix_label = "Elevated"

    spy_last = market.iloc[-1]
    spy_prev = market.iloc[-2]
    spy_change = 100 * (float(spy_last["close"]) / float(spy_prev["close"]) - 1)

    summary = {
        "buy": counts["BUY"],
        "wait": counts["WAIT"],
        "sell": counts["SELL"],
        "total": len(config.STOCKS),
        "vix": round(vix_now, 1),
        "vix_label": vix_label,
        "spy_close": float(spy_last["close"]),
        "spy_change": spy_change,
        "payday": int(sample_last["payday_value"]) == 1,
        "buy_score": config.BUY_SCORE,
        "sell_score": config.SELL_SCORE,
        "stop_atr": config.STOP_ATR,
        "risk_pct": round(100 * config.RISK_PER_TRADE, 1),
        "max_dd_pct": round(100 * config.MAX_DRAWDOWN, 0),
        "cost_pct": round(100 * config.COST, 2),
    }

    return render_template("decisions.html", lines=lines, summary=summary, date=LAST_DAY)


# ---------- Page 2: backtest ----------

@app.route("/backtest")
def backtest():
    return render_template(
        "backtest.html",
        columns=BACKTEST_CACHE["columns"],
        lines=BACKTEST_CACHE["metric_rows"],
        kpis=BACKTEST_CACHE["kpis"],
        trades=BACKTEST_CACHE["trades"],
        ablation=BACKTEST_CACHE["ablation"],
        charts_json=BACKTEST_CACHE["charts_json"],
        ablation_json=json.dumps(BACKTEST_CACHE["ablation"]),
        last_day=LAST_DAY,
    )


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

    # Build interactive price vs 200-day average series for Chart.js
    average = past["close"].rolling(config.TREND_DAYS).mean()
    tail_dates = past["date"].tail(252)
    tail_close = past["close"].tail(252)
    tail_avg = average.tail(252)
    price_series = {
        "labels": [str(d.date()) for d in tail_dates],
        "close": [round(float(v), 2) for v in tail_close],
        "avg200": [round(float(v), 2) if pd.notna(v) else None for v in tail_avg],
    }

    company, sector = STOCK_INFO.get(stock, (stock, "Equity"))
    real_price = float(real_day["close"])
    real_avg = float(average.iloc[-1]) if pd.notna(average.iloc[-1]) else None

    quick_dates = [
        {"label": "Latest", "date": LAST_DAY},
        {"label": "Apr 2025 Dip", "date": "2025-04-08"},
        {"label": "Oct 2022 Low", "date": "2022-10-12"},
        {"label": "COVID Crash", "date": "2020-03-16"},
    ]

    return render_template(
        "learn.html",
        stocks=config.STOCKS,
        stock_info=STOCK_INFO,
        stock=stock,
        company=company,
        sector=sector,
        real_price=real_price,
        real_avg=real_avg,
        date=str(real_day["date"].date()),
        first_day=FIRST_DAY,
        last_day=LAST_DAY,
        values=values,
        guess=guess,
        answer=answer,
        message=message,
        price_series_json=json.dumps(price_series),
        quick_dates=quick_dates,
    )


def make_answer(values, real_day, guess):
    """Everything the Learn page shows after the learner's guess."""
    day = simulator.simulate(values["trend"] / 100, values["momentum"] / 100,
                             values["rsi"], values["vix"], values["payday"])

    votes = []
    changes = []
    for factor in config.FACTORS:
        name = NAMES.get(factor, factor)
        v = int(day[factor])
        votes.append({
            "name": name,
            "vote_int": v,
            "vote": vote_text(v),
            "meaning": simulator.explain_vote(factor, day),
        })
        if day[factor] != real_day[factor]:
            changes.append(name + " went from " + vote_text(real_day[factor])
                           + " to " + vote_text(day[factor]))

    return {
        "decision": day["decision"],
        "score": int(day["score"]),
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

    figure = Figure(figsize=(10, 3.2), facecolor="#101624")
    part = figure.subplots()
    part.set_facecolor("#101624")
    part.plot(past["date"].tail(252), past["close"].tail(252), color="#38bdf8",
              linewidth=2, label="Price")
    part.plot(past["date"].tail(252), average.tail(252), color="#f59e0b",
              linewidth=1.8, linestyle="--", label="200-day average")
    part.set_ylabel("Price ($)", color="#94a3b8")
    part.tick_params(colors="#94a3b8", labelsize=9)
    legend = part.legend(frameon=False)
    for text in legend.get_texts():
        text.set_color("#e2e8f0")
    part.grid(axis="y", color="#1e293b", linewidth=0.8)
    part.spines[["top", "right"]].set_visible(False)
    part.spines["left"].set_color("#1e293b")
    part.spines["bottom"].set_color("#1e293b")
    figure.tight_layout()

    picture = io.BytesIO()          # a file kept in memory instead of on the disk
    figure.savefig(picture, format="png", dpi=130, facecolor="#101624")
    picture.seek(0)                 # go back to the start before sending it
    return send_file(picture, mimetype="image/png")


if __name__ == "__main__":
    app.run()
