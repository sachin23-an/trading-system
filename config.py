# config.py
# All settings live here. To change how the system behaves, start in this file.

# ---------- Market ----------
# A large US company from each of ten different sectors, picked as of early 2015.
# GE and DIS are kept on purpose even though they had very bad years later.
STOCKS = ["AAPL", "XOM", "BRK-B", "JNJ", "WMT", "GE", "DIS", "VZ", "DUK", "ECL"]
MARKET = "SPY"

# ---------- Dates ----------
DESIGN_START = "2017-01-01"   # 2015 and 2016 are used for warm-up and first ML training
DESIGN_END = "2022-12-31"
TEST_START = "2023-01-01"     # unseen data: only used for the final test
TEST_END = "2026-12-31"

# ---------- Factor settings ----------
TREND_DAYS = 200
MOMENTUM_DAYS = 63            # about 3 months of trading days
MOMENTUM_LIMIT = 0.03         # moves smaller than 3% get a 0 vote
RSI_DAYS = 14
RSI_LOW = 35
RSI_HIGH = 70
VIX_CALM = 20
VIX_FEAR = 30
VOL_SHORT_DAYS = 20           # recent stock swings (~1 month)
VOL_LONG_DAYS = 60            # normal stock swings (~3 months)
VOL_CALM = 0.85               # calmer than usual votes +1
VOL_WILD = 1.25               # wilder than usual votes -1

# ---------- Decision ----------
FACTORS = ["trend", "momentum", "rsi", "vix", "volatility"]
WEIGHTS = {"trend": 1, "momentum": 1, "rsi": 1, "vix": 1, "volatility": 1}
BUY_SCORE = 3
SELL_SCORE = -1

# ---------- Money and risk ----------
START_MONEY = 100000
RISK_PER_TRADE = 0.01         # plan to lose at most 1% of the account on one trade
ATR_DAYS = 14
STOP_ATR = 4                  # stop-loss is 4 x ATR below the entry price
MAX_POSITIONS = 5
MAX_POSITION_SIZE = 0.20      # one stock can use at most 20% of the account
MAX_DRAWDOWN = 0.15           # sell everything and stop trading after a 15% fall
COST = 0.001                  # 0.10% on every buy and every sell
MONTHLY_TARGET = 0.01         # goal: 1% per month

# ---------- Machine learning ----------
ML_DAYS_AHEAD = 10
ML_MARGIN = 0.02              # how far from the normal chance before we act
