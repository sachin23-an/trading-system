# report.py
# Calculates the results, draws the charts and saves the files.

import pandas as pd
import matplotlib
matplotlib.use("Agg")            # draw to a file, no window needed
import matplotlib.pyplot as plt
import config


def get_monthly_returns(history):
    """Profit or loss of every month, as a fraction (0.01 = 1%)."""
    account = pd.DataFrame(history).set_index("date")["account"]
    month_end = account.resample("ME").last()
    # The month before the first one ended with our starting money.
    previous = month_end.shift(1).fillna(config.START_MONEY)
    return month_end / previous - 1


def get_yearly_returns(history):
    account = pd.DataFrame(history).set_index("date")["account"]
    year_end = account.resample("YE").last()
    previous = year_end.shift(1).fillna(config.START_MONEY)
    return year_end / previous - 1


def get_results(history, trades):
    """All important numbers in one dictionary. Percent values are already x 100."""
    table = pd.DataFrame(history)
    account = table["account"]
    years = (table["date"].iloc[-1] - table["date"].iloc[0]).days / 365.25
    growth = account.iloc[-1] / config.START_MONEY

    daily = account.pct_change().dropna()
    # Sharpe: average return divided by how bumpy the ride was, for one year.
    sharpe = daily.mean() / daily.std() * (252 ** 0.5)

    highest = account.cummax()
    drawdown = account / highest - 1
    months = get_monthly_returns(history)

    results = {
        "Total return %": round(100 * (growth - 1), 1),
        "Return per year %": round(100 * (growth ** (1 / years) - 1), 1),
        "Sharpe": round(sharpe, 2),
        "Largest drawdown %": round(100 * drawdown.min(), 1),
        "Average money invested %": round(100 * table["invested"].mean(), 0),
        "Average month %": round(100 * months.mean(), 2),
        "Months that hit target %": round(100 * (months >= config.MONTHLY_TARGET).mean(), 0),
    }

    if len(trades) > 0:
        profits = pd.DataFrame(trades)
        wins = profits[profits["profit"] > 0]
        losses = profits[profits["profit"] <= 0]
        results["Trades"] = len(profits)
        results["Win rate %"] = round(100 * len(wins) / len(profits), 0)
        results["Average win $"] = round(wins["profit"].mean(), 0)
        results["Average loss $"] = round(losses["profit"].mean(), 0)
        results["Worst trade, % of account"] = profits["loss_of_account"].min()
    return results


def make_table(columns):
    """Make a markdown table. columns = dictionary: name -> results dictionary."""
    names = list(columns.keys())
    text = "| | " + " | ".join(names) + " |\n"
    text = text + "|---" * (len(names) + 1) + "|\n"
    for label in columns[names[0]]:
        line = "| " + label + " |"
        for name in names:
            line = line + " " + str(columns[name].get(label, "-")) + " |"
        text = text + line + "\n"
    return text


def draw_account_chart(histories, title, filename):
    """Top: account value. Bottom: how far below the last high we are."""
    colors = ["#257de0", "#f47230", "#00b894"]
    figure, (top, bottom) = plt.subplots(2, 1, figsize=(10, 7), sharex=True,
                                         height_ratios=[2, 1])
    number = 0
    for name in histories:
        table = pd.DataFrame(histories[name])
        drawdown = 100 * (table["account"] / table["account"].cummax() - 1)
        top.plot(table["date"], table["account"] / 1000, label=name,
                 color=colors[number], linewidth=2)
        bottom.plot(table["date"], drawdown, color=colors[number], linewidth=1.5)
        number = number + 1

    top.set_title(title, loc="left", fontsize=13)
    top.set_ylabel("Account (thousand $)")
    top.legend(frameon=False)
    bottom.set_ylabel("Below last high (%)")
    for part in [top, bottom]:
        part.grid(axis="y", color="#e7e7e7", linewidth=0.8)
        part.spines[["top", "right"]].set_visible(False)
    figure.tight_layout()
    figure.savefig(filename, dpi=130)
    plt.close(figure)


def draw_monthly_chart(history, title, filename):
    """One bar per month, with the target as a line."""
    months = 100 * get_monthly_returns(history)
    colors = []
    for value in months:
        if value >= 0:
            colors.append("#257de0")
        else:
            colors.append("#ec4647")

    figure, part = plt.subplots(figsize=(10, 4))
    # Dates are month-end days, so move each bar back to the middle of its month.
    middle = months.index - pd.Timedelta(days=15)
    part.bar(middle, months, width=22, color=colors)
    part.axhline(0, color="#666666", linewidth=0.8)
    target = 100 * config.MONTHLY_TARGET
    part.axhline(target, color="#191919", linewidth=1, linestyle="--",
                 label="Target " + str(round(target, 1)) + "%")
    part.set_title(title, loc="left", fontsize=13)
    part.set_ylabel("Profit in the month (%)")
    part.legend(frameon=False)
    part.grid(axis="y", color="#e7e7e7", linewidth=0.8)
    part.set_axisbelow(True)
    part.spines[["top", "right"]].set_visible(False)
    figure.tight_layout()
    figure.savefig(filename, dpi=130)
    plt.close(figure)
