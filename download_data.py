# download_data.py
# Optional: gets fresh prices. The data folder already has everything needed.
# Source: a public GitHub copy of daily Yahoo Finance prices.

import pandas as pd
import config

ADDRESS = "https://raw.githubusercontent.com/jiaren19/market-data/main/data/"

names = config.STOCKS + [config.MARKET, "VIX"]

for name in names:
    if name == "VIX":
        web_name = "%5EVIX"      # Yahoo calls it ^VIX
    else:
        web_name = name
    table = pd.read_csv(ADDRESS + web_name + ".csv")
    table.to_csv("data/" + name + ".csv", index=False)
    print(name, "saved,", len(table), "days, last day", table["date"].iloc[-1])
