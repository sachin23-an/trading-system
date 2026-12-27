# data.py
# Reads the price files and makes them clean.

import pandas as pd
import config


def load_prices(name):
    """Read one stock and adjust its prices for splits and dividends."""
    table = pd.read_csv("data/" + name + ".csv")
    table["date"] = pd.to_datetime(table["date"])
    table = table.dropna(subset=["open", "high", "low", "close", "adj_close"])
    table = table.drop_duplicates(subset=["date"])
    table = table.sort_values("date")

    # adj_close already includes splits and dividends.
    # We apply the same change to open, high and low so all four prices match.
    change = table["adj_close"] / table["close"]
    table["open"] = table["open"] * change
    table["high"] = table["high"] * change
    table["low"] = table["low"] * change
    table["close"] = table["adj_close"]

    return table[["date", "open", "high", "low", "close"]].reset_index(drop=True)


def load_vix():
    """Read the VIX (the market's fear index)."""
    table = pd.read_csv("data/VIX.csv")
    table["date"] = pd.to_datetime(table["date"])
    table = table[["date", "close"]]
    table = table.rename(columns={"close": "vix_value"})
    return table


def load_all():
    """Return a dictionary: stock name -> price table with a VIX column."""
    vix = load_vix()
    market = load_prices(config.MARKET)
    all_tables = {}

    for name in config.STOCKS:
        table = load_prices(name)
        table = table.merge(vix, on="date", how="left")
        # If VIX is missing on a day, use the last known value (never a future one).
        table["vix_value"] = table["vix_value"].ffill()

        # Every stock must have exactly the same days as SPY.
        if list(table["date"]) != list(market["date"]):
            raise ValueError(name + " has different dates from " + config.MARKET)
        all_tables[name] = table

    return all_tables, market
