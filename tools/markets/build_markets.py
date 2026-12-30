"""Build data/markets.json for the Not a Hedge Fund window from the private ledger.

Usage (from the repo root):  python3 tools/markets/build_markets.py PATH/TO/ledger.md
The ledger is NOT in this repo and must never be committed. Only percentages and
derived series are written out: no dollar amounts, deposits or account details.
SPY closes come from tools/markets/spy.csv. tools/markets/sync_spy.py (run by the
markets-sync GitHub Action) fetches new closes and fills in the S&P column, so a day
with no SPY row yet is written with "s": null and gets filled on the next sync.
"""
import csv, json, re, sys
from datetime import date

MONTHS = {m: i for i, m in enumerate("Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(), 1)}
NAMES = {"Bloom Energy": "BE", "Sandisk": "SNDK", "Dell": "DELL", "Vicor": "VICR", "Western Digital": "WDC",
         "Netflix": "NFLX", "Caterpillar": "CAT", "Disney": "DIS", "Alphabet": "GOOG"}
money = lambda s: float(s.replace("$", "").replace(",", "").replace("+", ""))

def table(text, heading):
    sec = text.split(heading, 1)[1].split("\n## ", 1)[0]
    rows = [l for l in sec.splitlines() if l.startswith("|")][2:]
    return [[c.strip() for c in r.strip("|").split("|")] for r in rows]

def ticker(name):
    m = re.search(r"\(([A-Z]{2,5})\)", name)
    if m: return m.group(1)
    for k, v in NAMES.items():
        if name.startswith(k): return v
    m = re.match(r"([A-Z]{2,5})\b", name)
    return m.group(1) if m else None

text = open(sys.argv[1], encoding="utf-8").read()
deposits = money(table(text, "## Money put in")[-1][1])

# Daily log -> time-weighted growth (deposits removed), on each US session date.
log, prev = [], None
for day, sess, val, dep, chg, net in table(text, "## Account value log"):
    mon, d1, d2, y = re.search(r"([A-Z][a-z]{2}) (\d+)(?: to (\d+))?, (\d{4})", sess.split("(")[0]).groups()
    dt = date(int(y), MONTHS[mon], int(d2 or d1))          # a combined post counts on its last session
    if day.strip() == "0": dt = date(2026, 11, 9)      # pre-market Nov 10 = Nov 9 close
    v, dp = money(val), money(dep)
    pct = re.search(r"\(([+-][\d.]+)%\)", chg)
    log.append({"day": day.split()[0], "date": dt.isoformat(), "v": v, "dep": dp,
                "chg": float(pct.group(1)) if pct else None,
                "net": float(re.search(r"\(([+-][\d.]+)%\)", net).group(1)) if "(" in net else None})
idx = 100.0
for i, r in enumerate(log):
    if i: idx *= (r["v"] - r["dep"]) / log[i - 1]["v"]
    r["idx"] = idx

spy = {r["date"]: float(r["close"]) for r in csv.DictReader(open(__file__.rsplit("/", 1)[0] + "/spy.csv"))}
base = spy[log[0]["date"]]
series = [{"d": r["date"], "day": r["day"], "p": round(r["idx"] - 100, 2),
           "s": round(100 * spy[r["date"]] / base - 100, 2) if r["date"] in spy else None} for r in log]

# Open positions: share of portfolio and unrealized P&L %.
total = log[-1]["v"]
positions, pl_by = [], {}
for pos, opened, entry, latest, net in table(text, "## Open positions"):
    if pos == "Cash":
        positions.append({"t": "Cash", "w": round(100 * money(re.search(r"\$[\d,.]+", latest).group()) / total, 1)})
        continue
    t, short = ticker(pos), "short" in pos.lower()
    cost = money(re.search(r"\$[\d,.]+", entry).group())
    val = money(re.search(r"\$[\d,.]+", latest).group())
    pl = float(re.match(r"([+-])\$([\d,.]+)", net).group(1) + re.match(r"[+-]\$([\d,.]+)", net).group(1).replace(",", ""))
    pl_by[t] = pl_by.get(t, 0) + pl
    positions.append({"t": t, "short": short, "w": round(100 * val / total, 1), "pl": round(100 * pl / cost, 1)})
positions.sort(key=lambda p: (p["t"] == "Cash", -p["w"]))

# All-time by ticker: realized (closed trades) + unrealized, as points of return on money put in.
for row in table(text, "## Closed trades"):
    if row[0].startswith("Total"): continue
    t = ticker(row[0]) or ticker(row[0].split(",")[0])
    if t: pl_by[t] = pl_by.get(t, 0) + money(row[5])
contrib = sorted(({"t": t, "c": round(100 * v / deposits, 2)} for t, v in pl_by.items()), key=lambda x: -x["c"])

days = [r for r in log if r["chg"] is not None]
best, worst = max(days, key=lambda r: r["chg"]), min(days, key=lambda r: r["chg"])
last = next(r for r in reversed(series) if r["s"] is not None)
out = {
    "updated": log[-1]["date"], "since": log[1]["date"],
    "series": series,
    "stats": {"total": log[-1]["net"], "twr": series[-1]["p"], "spy": last["s"],
              "best": {"chg": best["chg"], "day": best["day"], "date": best["date"]},
              "worst": {"chg": worst["chg"], "day": worst["day"], "date": worst["date"]},
              "days": int(re.sub(r"\D", "", log[-1]["day"]))},
    "positions": positions,
    "winners": [c for c in contrib if c["c"] > 0][:5],
    "losers": sorted([c for c in contrib if c["c"] < 0], key=lambda x: x["c"])[:5],
}
json.dump(out, open("data/markets.json", "w"), indent=1)
print(json.dumps(out["stats"]), "\nwinners", out["winners"], "\nlosers", out["losers"])
