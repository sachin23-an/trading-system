# app.py
# Production Flask server for SignalLens (5-Factor Trading Decision System).
# Serves the live JSON API (/api/*) and the compiled React frontend (frontend/dist/).
# Run locally: python app.py

import io
import os
import pandas as pd
from flask import Flask, jsonify, request, send_file, send_from_directory
from matplotlib.figure import Figure
import config
import data
import factors
import simulator
import report
from engine import add_rule_decisions
from backtest import run_backtest, buy_and_hold

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
FRONTEND_DIST = os.path.join(BASE_DIR, "frontend", "dist")
RESULTS_DIR = os.path.join(BASE_DIR, "results")

app = Flask(__name__, static_folder=None)

NAMES = {
    "trend": "Trend",
    "momentum": "Momentum",
    "rsi": "RSI",
    "vix": "VIX (market fear)",
    "volatility": "Volatility Ratio",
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

FIRST_DAY = "2016-01-04"
MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]


def load_tables():
    """Load every stock and add its factors and decisions."""
    loaded, loaded_market = data.load_all()
    for name in loaded:
        table = factors.add_all_factors(loaded[name])
        loaded[name] = add_rule_decisions(table)
    return loaded, loaded_market


def parse_ablation_from_numbers():
    """Read the real factor-removal table from results/numbers.md."""
    rows = []
    path = os.path.join(RESULTS_DIR, "numbers.md")
    try:
        with open(path, "r", encoding="utf-8") as f:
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


def build_backtest_payload(loaded_tables, loaded_market):
    """Precompute real backtest series, monthly return grids, comparison table, and trades."""
    test_hist, _ = run_backtest(loaded_tables, config.TEST_START, config.TEST_END)
    basket_hist = buy_and_hold(loaded_tables, config.TEST_START, config.TEST_END)
    spy_hist = buy_and_hold({"SPY": loaded_market}, config.TEST_START, config.TEST_END)

    def to_df(history):
        df = pd.DataFrame(history)
        df["dd"] = 100 * (df["account"] / df["account"].cummax() - 1)
        return df

    df_rules = to_df(test_hist)
    df_basket = to_df(basket_hist)
    df_spy = to_df(spy_hist)

    # Sample every 5th trading day plus the last day for smooth, crisp charts.
    idx = list(range(0, len(df_rules), 5))
    if idx[-1] != len(df_rules) - 1:
        idx.append(len(df_rules) - 1)

    equity_curve = []
    for i in idx:
        dt = df_rules["date"].iloc[i]
        equity_curve.append({
            "date": str(dt.date()),
            "month": dt.strftime("%b '%y"),
            "systemValue": round(float(df_rules["account"].iloc[i]), 0),
            "basketValue": round(float(df_basket["account"].iloc[i]), 0),
            "spyValue": round(float(df_spy["account"].iloc[i]), 0),
            "systemDd": round(float(df_rules["dd"].iloc[i]), 2),
            "spyDd": round(float(df_spy["dd"].iloc[i]), 2),
        })

    # Real monthly return grid (2023-2026) for both Rules and SPY
    sys_monthly = 100 * report.get_monthly_returns(test_hist)
    spy_monthly = 100 * report.get_monthly_returns(spy_hist)

    sys_map = {(d.year, d.month - 1): round(float(v), 2) for d, v in sys_monthly.items()}
    spy_map = {(d.year, d.month - 1): round(float(v), 2) for d, v in spy_monthly.items()}

    monthly_returns = []
    years = sorted(set(d.year for d in sys_monthly.index))
    for y in years:
        for m_idx in range(12):
            monthly_returns.append({
                "year": int(y),
                "monthIndex": m_idx,
                "monthLabel": MONTHS_SHORT[m_idx],
                "systemPct": sys_map.get((y, m_idx)),
                "spyPct": spy_map.get((y, m_idx)),
            })

    # Exact comparison table from results/test_results.csv
    results_df = pd.read_csv(os.path.join(RESULTS_DIR, "test_results.csv"))
    columns = list(results_df.columns)
    metric_rows = results_df.fillna("-").values.tolist()
    kpi_map = {str(r[0]): r for r in metric_rows}

    def num(metric, col_idx=1, default=0.0):
        row = kpi_map.get(metric)
        if row is None or row[col_idx] == "-":
            return default
        return float(row[col_idx])

    headline = {
        "periodLabel": f"{config.TEST_START[:4]} – {str(df_rules['date'].iloc[-1].date())} (unseen data)",
        "startCapital": int(config.START_MONEY),
        "systemAnnualReturnPct": num("Return per year %", 1),
        "systemTotalReturnPct": num("Total return %", 1),
        "systemSharpe": num("Sharpe", 1),
        "systemMaxDrawdownPct": abs(num("Largest drawdown %", 1)),
        "systemWinRatePct": num("Win rate %", 1),
        "systemTrades": int(num("Trades", 1)),
        "systemAvgInvestedPct": num("Average money invested %", 1),
        "systemAvgMonthPct": num("Average month %", 1),
        "systemTargetMonthsPct": num("Months that hit target %", 1),
        "systemAvgWin": num("Average win $", 1),
        "systemAvgLoss": num("Average loss $", 1),
        "systemWorstTradePct": num("Worst trade, % of account", 1),
        "basketAnnualReturnPct": num("Return per year %", 3),
        "basketMaxDrawdownPct": abs(num("Largest drawdown %", 3)),
        "basketSharpe": num("Sharpe", 3),
        "spyAnnualReturnPct": num("Return per year %", 4),
        "spyMaxDrawdownPct": abs(num("Largest drawdown %", 4)),
        "spySharpe": num("Sharpe", 4),
    }

    trades_df = pd.read_csv(os.path.join(RESULTS_DIR, "trades_test.csv"))
    trades_df = trades_df.sort_values("sell_date", ascending=False)
    trades = []
    for row in trades_df.to_dict("records"):
        trades.append({
            "stock": row["stock"],
            "buy_date": row["buy_date"],
            "buy_price": round(float(row["buy_price"]), 2),
            "sell_date": row["sell_date"],
            "sell_price": round(float(row["sell_price"]), 2),
            "shares": int(row["shares"]),
            "profit": round(float(row["profit"]), 2),
            "profit_pct": round(float(row["profit_percent"]), 2),
            "account_pct": round(float(row["loss_of_account"]), 2),
            "buy_reason": row["buy_reason"],
            "sell_reason": row["sell_reason"],
        })

    return {
        "headline": headline,
        "years": years,
        "equity_curve": equity_curve,
        "monthly_returns": monthly_returns,
        "comparison": {"columns": columns, "rows": metric_rows},
        "ablation": parse_ablation_from_numbers(),
        "trades": trades,
    }


def get_stock(text):
    if text in config.STOCKS:
        return text
    return config.STOCKS[0]


def get_past(stock, date_text):
    date = pd.to_datetime(date_text, errors="coerce")
    if pd.isna(date) or date > pd.Timestamp(LAST_DAY):
        date = pd.Timestamp(LAST_DAY)
    if date < pd.Timestamp(FIRST_DAY):
        date = pd.Timestamp(FIRST_DAY)
    table = tables[stock]
    return table[table["date"] <= date]


def clamp_float(value, default, lowest, highest):
    try:
        num = float(value)
    except (TypeError, ValueError):
        return default
    if num != num:  # NaN check
        return default
    return min(max(num, lowest), highest)


# Initialize cached market tables & backtest once on startup
tables, market = load_tables()
LAST_DAY = str(tables[config.STOCKS[0]]["date"].iloc[-1].date())
BACKTEST_PAYLOAD = build_backtest_payload(tables, market)


# ---------- JSON API Endpoints ----------

@app.route("/api/decisions")
def api_decisions():
    """Return latest real 5-factor votes, inputs, prices, and decisions for all 10 US stocks."""
    stocks = []
    for ticker in config.STOCKS:
        df = tables[ticker]
        last = df.iloc[-1]
        prev = df.iloc[-2]
        company, sector = STOCK_INFO.get(ticker, (ticker, "Equity"))
        price = float(last["close"])
        prev_price = float(prev["close"])
        change_pct = 100 * (price / prev_price - 1) if prev_price else 0.0
        atr = float(last["atr"])
        stop_est = max(0.0, price - config.STOP_ATR * atr)

        stocks.append({
            "ticker": ticker,
            "company": company,
            "sector": sector,
            "samplePrice": round(price, 2),
            "sampleChangePct": round(change_pct, 2),
            "atr": round(atr, 2),
            "stopEst": round(stop_est, 2),
            "votes": {
                "trend": int(last["trend"]),
                "momentum": int(last["momentum"]),
                "rsi": int(last["rsi"]),
                "vix": int(last["vix"]),
                "volatility": int(last["volatility"]),
            },
            "inputs": {
                "trendPctVs200d": round(100 * float(last["trend_value"]), 1),
                "momentum3mPct": round(100 * float(last["momentum_value"]), 1),
                "rsiValue": round(float(last["rsi_value"]), 1),
                "vixValue": round(float(last["vix_value"]), 1),
                "volatilityRatio": round(float(last["volatility_value"]), 2),
            },
            "total": int(last["score"]),
            "decision": str(last["decision"]),
            "reason": str(last["reason"]),
            "isReferenceExample": ticker in ("GE", "AAPL"),
            "asOfLabel": f"Close {LAST_DAY}",
        })

    sample_last = tables[config.STOCKS[0]].iloc[-1]
    spy_last = market.iloc[-1]
    spy_prev = market.iloc[-2]
    spy_change = 100 * (float(spy_last["close"]) / float(spy_prev["close"]) - 1)

    return jsonify({
        "as_of": LAST_DAY,
        "vix": round(float(sample_last["vix_value"]), 1),
        "spy_close": round(float(spy_last["close"]), 2),
        "spy_change_pct": round(spy_change, 2),
        "rules": {
            "trend_days": config.TREND_DAYS,
            "momentum_days": config.MOMENTUM_DAYS,
            "momentum_limit_pct": round(100 * config.MOMENTUM_LIMIT, 1),
            "rsi_days": config.RSI_DAYS,
            "rsi_low": config.RSI_LOW,
            "rsi_high": config.RSI_HIGH,
            "vix_calm": config.VIX_CALM,
            "vix_fear": config.VIX_FEAR,
            "vol_short_days": config.VOL_SHORT_DAYS,
            "vol_long_days": config.VOL_LONG_DAYS,
            "vol_calm": config.VOL_CALM,
            "vol_wild": config.VOL_WILD,
            "buy_score": config.BUY_SCORE,
            "sell_score": config.SELL_SCORE,
            "stop_atr": config.STOP_ATR,
            "risk_per_trade_pct": round(100 * config.RISK_PER_TRADE, 1),
            "max_position_pct": round(100 * config.MAX_POSITION_SIZE, 0),
            "max_drawdown_pct": round(100 * config.MAX_DRAWDOWN, 0),
            "cost_pct": round(100 * config.COST, 2),
            "monthly_target_pct": round(100 * config.MONTHLY_TARGET, 1),
        },
        "stocks": stocks,
    })


@app.route("/api/backtest")
def api_backtest():
    """Return real backtest metrics, $100k equity curve, monthly grids, ablation, and trades."""
    return jsonify(BACKTEST_PAYLOAD)


@app.route("/api/learn/scenario")
def api_learn_scenario():
    """Return real price history (252d vs 200DMA) and factor inputs for a stock and date."""
    ticker = get_stock(request.args.get("stock"))
    past = get_past(ticker, request.args.get("date"))
    real_day = past.iloc[-1]
    actual_date = str(real_day["date"].date())
    company, sector = STOCK_INFO.get(ticker, (ticker, "Equity"))

    average = past["close"].rolling(config.TREND_DAYS).mean()
    tail = past.tail(252)
    tail_avg = average.tail(252)

    # Sample ~63 points evenly (keeping exact 3M ago & selected day) for snappy responsive chart
    n = len(tail)
    step = max(1, n // 60)
    indices = list(range(0, n, step))
    if indices[-1] != n - 1:
        indices.append(n - 1)
    mom_idx = max(0, n - 1 - config.MOMENTUM_DAYS)

    price_series = []
    for pos in indices:
        row = tail.iloc[pos]
        ma_val = tail_avg.iloc[pos]
        price_series.append({
            "dayLabel": str(row["date"].date()),
            "price": round(float(row["close"]), 2),
            "ma200": round(float(ma_val), 2) if pd.notna(ma_val) else round(float(row["close"]), 2),
            "isSelectedDay": pos == n - 1,
            "isMomentumStart": abs(pos - mom_idx) < step,
        })

    # Also ensure the exact 3M-ago date label exists
    mom_date_label = str(tail.iloc[mom_idx]["date"].date())

    return jsonify({
        "id": f"{ticker.lower()}-{actual_date}",
        "ticker": ticker,
        "company": company,
        "sector": sector,
        "date": actual_date,
        "dateLabel": f"Real Close · {actual_date}",
        "first_day": FIRST_DAY,
        "last_day": LAST_DAY,
        "momentum_start_label": mom_date_label,
        "inputs": {
            "trendPctVs200d": round(100 * float(real_day["trend_value"]), 1),
            "momentum3mPct": round(100 * float(real_day["momentum_value"]), 1),
            "rsiValue": round(float(real_day["rsi_value"]), 1),
            "vixValue": round(float(real_day["vix_value"]), 1),
            "volatilityRatio": round(float(real_day["volatility_value"]), 2),
        },
        "votes": {
            "trend": int(real_day["trend"]),
            "momentum": int(real_day["momentum"]),
            "rsi": int(real_day["rsi"]),
            "vix": int(real_day["vix"]),
            "volatility": int(real_day["volatility"]),
        },
        "total": int(real_day["score"]),
        "decision": str(real_day["decision"]),
        "priceSeries": price_series,
        "presets": [
            {"label": "Latest Close", "date": LAST_DAY},
            {"label": "Apr 2025 Dip", "date": "2025-04-08"},
            {"label": "Oct 2022 Low", "date": "2022-10-12"},
            {"label": "COVID Crash", "date": "2020-03-16"},
        ],
    })


@app.route("/api/learn/simulate", methods=["POST"])
def api_learn_simulate():
    """Run the real Python decision engine & 10-day similar-day lookup on modified factors."""
    payload = request.get_json(silent=True) or {}
    trend_pct = clamp_float(payload.get("trendPctVs200d"), 0.0, -50.0, 50.0)
    mom_pct = clamp_float(payload.get("momentum3mPct"), 0.0, -50.0, 50.0)
    rsi_val = clamp_float(payload.get("rsiValue"), 50.0, 0.0, 100.0)
    vix_val = clamp_float(payload.get("vixValue"), 18.0, 9.0, 85.0)
    vol_ratio = clamp_float(payload.get("volatilityRatio"), 1.0, 0.2, 3.0)

    day = simulator.simulate(trend_pct / 100.0, mom_pct / 100.0, rsi_val, vix_val, vol_ratio)
    similar = simulator.find_similar_days(tables, day)

    explanations = {}
    votes = {}
    for factor in config.FACTORS:
        votes[factor] = int(day[factor])
        explanations[factor] = simulator.explain_vote(factor, day)

    return jsonify({
        "inputs": {
            "trendPctVs200d": round(trend_pct, 1),
            "momentum3mPct": round(mom_pct, 1),
            "rsiValue": round(rsi_val, 1),
            "vixValue": round(vix_val, 1),
            "volatilityRatio": round(vol_ratio, 2),
        },
        "votes": votes,
        "total": int(day["score"]),
        "decision": str(day["decision"]),
        "why": simulator.explain_decision(day),
        "explanations": explanations,
        "similar_days": {
            "horizon_days": int(config.ML_DAYS_AHEAD),
            "count": int(similar["count"]),
            "positive_share_pct": int(similar.get("went_up", 0)) if similar["count"] > 0 else None,
            "avg_return_pct": float(similar.get("average_return", 0.0)) if similar["count"] > 0 else None,
            "normal_up_pct": int(similar["normal_up"]),
            "normal_return_pct": float(similar["normal_return"]),
        },
    })


# ---------- Legacy asset / chart endpoints ----------

@app.route("/results/<path:filename>")
def result_file(filename):
    return send_from_directory(RESULTS_DIR, filename)


@app.route("/chart")
def chart():
    stock = get_stock(request.args.get("stock"))
    past = get_past(stock, request.args.get("date"))
    average = past["close"].rolling(config.TREND_DAYS).mean()

    figure = Figure(figsize=(10, 3.2), facecolor="#12161C")
    part = figure.subplots()
    part.set_facecolor("#12161C")
    part.plot(past["date"].tail(252), past["close"].tail(252), color="#3B82F6", linewidth=2, label="Price")
    part.plot(past["date"].tail(252), average.tail(252), color="#D97706", linewidth=1.8, linestyle="--", label="200-day average")
    part.set_ylabel("Price ($)", color="#94A3B8")
    part.tick_params(colors="#94A3B8", labelsize=9)
    legend = part.legend(frameon=False)
    for text in legend.get_texts():
        text.set_color("#E2E8F0")
    part.grid(axis="y", color="#222832", linewidth=0.8)
    part.spines[["top", "right"]].set_visible(False)
    part.spines["left"].set_color("#222832")
    part.spines["bottom"].set_color("#222832")
    figure.tight_layout()

    picture = io.BytesIO()
    figure.savefig(picture, format="png", dpi=130, facecolor="#12161C")
    picture.seek(0)
    return send_file(picture, mimetype="image/png")


# ---------- Serve Built React SPA (frontend/dist) ----------

@app.route("/", defaults={"path": ""})
@app.route("/<path:path>")
def serve_spa(path):
    if path.startswith("api/"):
        return jsonify({"error": "Not found"}), 404
    full_path = os.path.join(FRONTEND_DIST, path)
    if path and os.path.isfile(full_path):
        return send_from_directory(FRONTEND_DIST, path)
    return send_from_directory(FRONTEND_DIST, "index.html")


if __name__ == "__main__":
    app.run()
