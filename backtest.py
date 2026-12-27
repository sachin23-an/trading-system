# backtest.py
# Goes through history one day at a time and pretends to trade.
#
# Order of events on each day:
#   1. OPEN   - do the trades we decided on yesterday
#   2. DAY    - check if any stop-loss was hit
#   3. CLOSE  - count our money, check the drawdown limit, decide for tomorrow

import config


def calculate_shares(account, cash, price, stop):
    """How many shares can we buy without breaking a risk rule?"""
    risk_money = account * config.RISK_PER_TRADE
    loss_per_share = price - stop
    shares_by_risk = risk_money / loss_per_share

    shares_by_size = account * config.MAX_POSITION_SIZE / price
    shares_by_cash = cash / (price * (1 + config.COST))

    # The smallest number obeys all three rules. int() removes the decimal part.
    return int(min(shares_by_risk, shares_by_size, shares_by_cash))


def close_position(name, position, date, price, why, trades):
    """Sell one position, save the trade, and return the money we receive."""
    money_in = position["shares"] * price * (1 - config.COST)
    profit = money_in - position["money_spent"]

    trade = {
        "stock": name,
        "buy_date": position["buy_date"],
        "buy_price": round(position["buy_price"], 2),
        "shares": position["shares"],
        "stop": round(position["stop"], 2),
        "sell_date": date,
        "sell_price": round(price, 2),
        "profit": round(profit, 2),
        "profit_percent": round(100 * profit / position["money_spent"], 2),
        "loss_of_account": round(100 * profit / position["account_at_buy"], 2),
        "buy_reason": position["buy_reason"],
        "sell_reason": why,
    }
    trades.append(trade)
    return money_in


def get_rank(item):
    """Used for sorting: best score first. If scores are equal, best momentum first."""
    return (item["score"], item["momentum_value"])


def run_backtest(tables, start, end):
    """Run the whole test. Returns daily account values and the list of trades."""
    # Turn each table into a list of rows, so rows[name][5] is day number 5.
    rows = {}
    for name in tables:
        table = tables[name]
        table = table[(table["date"] >= start) & (table["date"] <= end)]
        rows[name] = table.to_dict("records")

    names = list(rows.keys())
    number_of_days = len(rows[names[0]])

    cash = config.START_MONEY
    account = config.START_MONEY
    highest_account = config.START_MONEY
    positions = {}        # stocks we own now
    to_sell = {}          # decided yesterday: stock -> reason
    to_buy = []           # decided yesterday: list of stocks, best first
    trading_stopped = False
    history = []
    trades = []

    for i in range(number_of_days):
        date = rows[names[0]][i]["date"]

        # ---------- 1. OPEN: do yesterday's decisions ----------
        for name in to_sell:
            if name in positions:
                price = rows[name][i]["open"]
                cash = cash + close_position(name, positions[name], date, price,
                                             to_sell[name], trades)
                del positions[name]

        for item in to_buy:
            if len(positions) >= config.MAX_POSITIONS:
                break
            name = item["name"]
            price = rows[name][i]["open"]
            stop = price - config.STOP_ATR * item["atr"]
            shares = calculate_shares(account, cash, price, stop)
            if shares > 0:
                money_spent = shares * price * (1 + config.COST)
                cash = cash - money_spent
                positions[name] = {
                    "shares": shares,
                    "buy_price": price,
                    "buy_date": date,
                    "stop": stop,
                    "money_spent": money_spent,
                    "account_at_buy": account,
                    "buy_reason": item["reason"],
                }

        # ---------- 2. DAY: check stop-losses ----------
        for name in list(positions.keys()):
            today = rows[name][i]
            stop = positions[name]["stop"]
            if today["low"] <= stop:
                # If the price opened below the stop, we only get the open price.
                price = min(today["open"], stop)
                cash = cash + close_position(name, positions[name], date, price,
                                             "stop-loss hit", trades)
                del positions[name]

        # ---------- 3. CLOSE: count money ----------
        account = cash
        for name in positions:
            account = account + positions[name]["shares"] * rows[name][i]["close"]
        invested = 1 - cash / account
        history.append({"date": date, "account": account, "invested": invested})

        highest_account = max(highest_account, account)
        drawdown = 1 - account / highest_account

        # ---------- decide for tomorrow ----------
        to_sell = {}
        to_buy = []

        if drawdown >= config.MAX_DRAWDOWN:
            trading_stopped = True

        if trading_stopped:
            for name in positions:
                to_sell[name] = "15% drawdown limit"
            continue

        for name in names:
            today = rows[name][i]
            if name in positions and today["decision"] == "SELL":
                to_sell[name] = today["reason"]
            if name not in positions and today["decision"] == "BUY":
                to_buy.append({"name": name, "score": today["score"],
                               "momentum_value": today["momentum_value"],
                               "atr": today["atr"], "reason": today["reason"]})

        to_buy.sort(key=get_rank, reverse=True)

    # Sell whatever is left on the last day so every trade has a result.
    last = number_of_days - 1
    for name in list(positions.keys()):
        today = rows[name][last]
        cash = cash + close_position(name, positions[name], today["date"],
                                     today["close"], "end of test", trades)
    history[last]["account"] = cash

    return history, trades


def buy_and_hold(tables, start, end):
    """Benchmark: split the money equally, buy on day one, never sell until the end."""
    money_each = config.START_MONEY / len(tables)
    total = None
    dates = None

    for name in tables:
        table = tables[name]
        table = table[(table["date"] >= start) & (table["date"] <= end)]
        first_open = table["open"].iloc[0]
        shares = money_each * (1 - config.COST) / first_open
        value = shares * table["close"].to_numpy()
        if total is None:
            total = value
            dates = list(table["date"])
        else:
            total = total + value

    total[-1] = total[-1] * (1 - config.COST)

    history = []
    for i in range(len(dates)):
        history.append({"date": dates[i], "account": total[i], "invested": 1})
    return history
