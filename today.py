# today.py
# Short demo: shows the latest decision for every stock, with the reason.

import config
import data
import factors
from engine import add_rule_decisions

tables, market = data.load_all()
print("Decisions after the close on", market["date"].iloc[-1].date())
print("(BUY and SELL happen at the next open. WAIT = keep it or stay out.)")
print()

for name in config.STOCKS:
    table = factors.add_all_factors(tables[name])
    table = add_rule_decisions(table)
    last = table.iloc[-1]
    print(name.ljust(6), last["decision"].ljust(5), last["reason"])
