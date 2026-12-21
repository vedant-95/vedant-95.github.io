"""Write data/shorts.json: the channel's latest YouTube Shorts, newest first.

Reads the channel's public RSS feed (no API key needed). Regular videos
(links to /watch) are skipped so only Shorts show in the row.
"""
import json, sys, time, urllib.error, urllib.request, xml.etree.ElementTree as ET

CHANNEL = "UCnMzS62iq4tpQ1WdRh0-AyA"
FEED = f"https://www.youtube.com/feeds/videos.xml?channel_id={CHANNEL}"
NS = {"a": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015"}

# YouTube's feed sometimes answers 503 or times out for a while. Retry a few
# times, and if it is still down, keep the current shorts and skip this run
# instead of failing (the next scheduled run picks up anything new).
req = urllib.request.Request(FEED, headers={"User-Agent": "Mozilla/5.0"})
body = None
for wait in (0, 15, 45, 90):
    time.sleep(wait)
    try:
        body = urllib.request.urlopen(req, timeout=30).read()
        break
    except (urllib.error.URLError, TimeoutError) as err:
        print(f"feed not reachable ({err}), retrying" if wait < 90 else f"feed not reachable ({err})")
if body is None:
    print("::warning::YouTube feed unavailable, kept the current shorts")
    sys.exit(0)
root = ET.fromstring(body)
shorts = []
for e in root.findall("a:entry", NS):
    link = e.find("a:link", NS).get("href", "")
    if "/shorts/" not in link:
        continue
    shorts.append({
        "id": e.find("yt:videoId", NS).text,
        "title": e.find("a:title", NS).text,
        "published": e.find("a:published", NS).text,
    })
shorts.sort(key=lambda s: s["published"], reverse=True)
with open("data/shorts.json", "w") as f:
    json.dump(shorts[:15], f, indent=1)
print(len(shorts), "shorts")
