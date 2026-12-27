# factors.py
# The five factors. First we calculate a value for each one, using today and the past.
# Then add_votes() turns every value into a vote: +1, 0 or -1.

import config


def add_trend(table):
    """Trend: how far is the price above or below its 200-day average?"""
    average = table["close"].rolling(config.TREND_DAYS).mean()
    table["trend_value"] = table["close"] / average - 1
    return table


def add_momentum(table):
    """Momentum: how much has the price changed over the last 3 months?"""
    old_price = table["close"].shift(config.MOMENTUM_DAYS)
    table["momentum_value"] = table["close"] / old_price - 1
    return table


def add_rsi(table):
    """RSI: has the price moved too far, too fast? Low = cheap, high = expensive."""
    change = table["close"].diff()
    gain = change.clip(lower=0)       # keep only the up moves
    loss = -change.clip(upper=0)      # keep only the down moves, as positive numbers

    average_gain = gain.rolling(config.RSI_DAYS).mean()
    average_loss = loss.rolling(config.RSI_DAYS).mean()
    table["rsi_value"] = 100 * average_gain / (average_gain + average_loss)
    return table


def add_payday(table):
    """Our own factor: is it a time when US salaries and 401(k) money arrive?"""
    day = table["date"].dt.day
    month_end = (day >= 28) | (day <= 3)
    mid_month = (day >= 13) & (day <= 16)

    table["payday_value"] = 0
    table.loc[month_end | mid_month, "payday_value"] = 1
    return table


def add_votes(table):
    """Turn the five values into votes. The backtest and the Learn page both use
    this function, so they always follow the same rules."""
    table["trend"] = 0
    table.loc[table["trend_value"] > 0, "trend"] = 1
    table.loc[table["trend_value"] < 0, "trend"] = -1

    table["momentum"] = 0
    table.loc[table["momentum_value"] > config.MOMENTUM_LIMIT, "momentum"] = 1
    table.loc[table["momentum_value"] < -config.MOMENTUM_LIMIT, "momentum"] = -1

    table["rsi"] = 0
    table.loc[table["rsi_value"] < config.RSI_LOW, "rsi"] = 1
    table.loc[table["rsi_value"] > config.RSI_HIGH, "rsi"] = -1

    # VIX comes from its own file, so it already has a value.
    table["vix"] = 0
    table.loc[table["vix_value"] < config.VIX_CALM, "vix"] = 1
    table.loc[table["vix_value"] > config.VIX_FEAR, "vix"] = -1

    table["payday"] = table["payday_value"]
    return table


def add_atr(table):
    """ATR: how much the price normally moves in a day. Used for the stop-loss."""
    yesterday = table["close"].shift(1)
    table["move1"] = table["high"] - table["low"]
    table["move2"] = (table["high"] - yesterday).abs()
    table["move3"] = (table["low"] - yesterday).abs()
    biggest_move = table[["move1", "move2", "move3"]].max(axis=1)
    table["atr"] = biggest_move.rolling(config.ATR_DAYS).mean()
    return table.drop(columns=["move1", "move2", "move3"])


def add_all_factors(table):
    table = add_trend(table)
    table = add_momentum(table)
    table = add_rsi(table)
    table = add_payday(table)
    table = add_votes(table)
    table = add_atr(table)
    return table
