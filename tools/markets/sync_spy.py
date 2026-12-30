"""Fetch SPY daily closes and fill the S&P 500 column of data/markets.json.

Run by .github/workflows/markets-sync.yml on weekdays after the US close and whenever
data/markets.json is pushed. Needs no ledger and no keys: it only touches spy.csv and
the "s" values / stats.spy in markets.json. Exits 0 without changes if the quote
source is down, so the site keeps the last good data.
"""
import csv, io, json, sys, time, urllib.request
from datetime import datetime, timezone

HERE = __file__.rsplit("/", 1)[0]
CSV, JSON = HERE + "/spy.csv", "data/markets.json"
UA = {"User-Agent": "Mozilla/5.0 (portfolio markets sync)"}

def get(url):
    for wait in (0, 15, 45):
        time.sleep(wait)
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
                return r.read().decode()
        except Exception as e:
            print("fetch failed:", url, e)
    return None

def yahoo():
    t = get("https://query1.finance.yahoo.com/v8/finance/chart/SPY?range=3mo&interval=1d")
    if not t: return {}
    r = json.loads(t)["chart"]["result"][0]
    tz = r["meta"].get("gmtoffset", -18000)
    closes = r["indicators"]["quote"][0]["close"]
    return {datetime.fromtimestamp(ts + tz, timezone.utc).date().isoformat(): round(c, 2)
            for ts, c in zip(r["timestamp"], closes) if c is not None}

def stooq():
    t = get("https://stooq.com/q/d/l/?s=spy.us&i=d")
    if not t or not t.startswith("Date"): return {}
    return {row["Date"]: round(float(row["Close"]), 2) for row in csv.DictReader(io.StringIO(t))}

spy = {r["date"]: r["close"] for r in csv.DictReader(open(CSV))}
fresh = yahoo() or stooq()
if not fresh:
    print("::warning::No SPY quotes fetched; keeping existing data"); sys.exit(0)
# Only add finished sessions: skip today's bar until it is after the close (21:00 UTC).
now = datetime.now(timezone.utc)
today = now.date().isoformat()
for d, c in fresh.items():
    if d == today and now.hour < 21: continue
    if d not in spy: spy[d] = f"{c:.2f}"
with open(CSV, "w", newline="") as f:
    w = csv.writer(f); w.writerow(["date", "close"])
    for d in sorted(spy): w.writerow([d, spy[d]])

m = json.load(open(JSON))
base = float(spy[m["series"][0]["d"]])
for r in m["series"]:
    r["s"] = round(100 * float(spy[r["d"]]) / base - 100, 2) if r["d"] in spy else None
m["stats"]["spy"] = next(r["s"] for r in reversed(m["series"]) if r["s"] is not None)
json.dump(m, open(JSON, "w"), indent=1)
print("S&P since start:", m["stats"]["spy"], "| missing:", [r["d"] for r in m["series"] if r["s"] is None])
