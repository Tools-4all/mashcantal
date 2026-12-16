#!/usr/bin/env python3
"""מדד המחירים לצרכן - כללי (קוד 120010) מה-API של הלמ"ס.

    python3 automation/fetch_cpi.py          מדפיס את הערך האחרון ואת החודש שלו
    python3 automation/fetch_cpi.py --json   מדפיס 61 חודשים אחרונים (JSON) לחישוב השדות לפי CPI.md

ספרייה סטנדרטית בלבד, בלי התקנות.
"""
import json
import sys
import urllib.request

URL = ("https://api.cbs.gov.il/index/data/price"
       "?id=120010&format=json&download=false&lang=he&last={n}")


def fetch(n):
    req = urllib.request.Request(URL.format(n=n), headers={"User-Agent": "Mozilla/5.0 (cpi-fetch)"})
    with urllib.request.urlopen(req, timeout=30) as r:
        data = json.load(r)
    series = data["month"][0]
    if series["code"] != 120010:
        sys.exit(f"קוד לא צפוי בתשובה: {series['code']}")
    return series["date"]  # מהחדש לישן


def main():
    if "--json" in sys.argv:
        json.dump(fetch(61), sys.stdout, ensure_ascii=False, indent=1)
        return
    x = fetch(1)[0]
    print(f"חודש המדד: {x['month']:02d}.{x['year']} ({x['monthDesc']} {x['year']})")
    print(f"ערך: {x['currBase']['value']} (בסיס: {x['currBase']['baseDesc']})")
    print(f"שינוי חודשי: {x['percent']}%  |  12 חודשים: {x['percentYear']}%")


if __name__ == "__main__":
    main()
