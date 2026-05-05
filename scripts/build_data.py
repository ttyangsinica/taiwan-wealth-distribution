import json
import math
import sys
from pathlib import Path

import pandas as pd


VERSION = "couple_23_pind"


def clean_value(value):
    if value is None:
        return None
    if isinstance(value, float) and (math.isnan(value) or math.isinf(value)):
        return None
    if hasattr(value, "item"):
        return clean_value(value.item())
    return value


def records(df, fields):
    out = []
    for _, row in df.iterrows():
        item = {}
        for name, idx in fields:
            item[name] = clean_value(row.iloc[idx])
        out.append(item)
    return out


def latest_row(items, year_key="year"):
    return max(items, key=lambda x: x[year_key])


def main():
    if len(sys.argv) < 3:
        raise SystemExit("Usage: build_data.py input.xlsx output.json")

    source = Path(sys.argv[1])
    target = Path(sys.argv[2])
    xl = pd.ExcelFile(source)

    top = xl.parse(xl.sheet_names[0])
    assets = xl.parse(xl.sheet_names[1])
    age = xl.parse(xl.sheet_names[2])
    gini = xl.parse(xl.sheet_names[3])
    growth = xl.parse(xl.sheet_names[4])

    top = top[top.iloc[:, 0] == VERSION].copy()
    assets = assets[assets.iloc[:, 0] == VERSION].copy()
    age = age[age.iloc[:, 0] == VERSION].copy()
    gini = gini[gini.iloc[:, 0] == VERSION].copy()
    growth = growth[growth.iloc[:, 0] == VERSION].copy()

    top_records = records(
        top,
        [
            ("group", 1),
            ("year", 2),
            ("population", 3),
            ("share", 4),
            ("realEstateShare", 5),
            ("depositShare", 10),
            ("listedStockShare", 13),
            ("privateStockShare", 16),
            ("indirectListedShare", 18),
            ("indirectPrivateShare", 21),
            ("averageNetWealth", 22),
        ],
    )

    asset_records = records(
        assets,
        [
            ("year", 1),
            ("class", 2),
            ("population", 3),
            ("realEstateNet", 4),
            ("debt", 7),
            ("deposits", 8),
            ("otherAssets", 9),
            ("listedStocks", 11),
            ("privateStocks", 14),
            ("indirectListedStocks", 16),
            ("indirectPrivateStocks", 19),
            ("averageNetWealth", 20),
        ],
    )

    age_records = records(
        age,
        [
            ("year", 1),
            ("ageGroup", 2),
            ("population", 3),
            ("wealthShare", 4),
            ("averageWealth", 5),
        ],
    )

    gini_records = []
    for _, row in gini.iterrows():
        roc_year = clean_value(row.iloc[1])
        gini_records.append(
            {
                "year": int(roc_year) + 1911,
                "population": clean_value(row.iloc[2]),
                "realEstate": clean_value(row.iloc[3]),
                "listedStocks": clean_value(row.iloc[4]),
                "deposits": clean_value(row.iloc[5]),
                "debt": clean_value(row.iloc[6]),
                "indirectStocks": clean_value(row.iloc[7]),
                "gini": clean_value(row.iloc[8]),
            }
        )

    growth_records = records(
        growth,
        [
            ("age", 1),
            ("population", 2),
            ("wealthGrowth2023v2004", 3),
            ("wealthGrowth2023v2014", 20),
            ("wealthGrowth2014v2004", 37),
        ],
    )

    top1 = [x for x in top_records if x["group"] == "top1"]
    top10 = [x for x in top_records if x["group"] == "top10"]
    top001 = [x for x in top_records if x["group"] == "top001"]

    summary = {
        "version": VERSION,
        "sourceFile": source.name,
        "lastUpdated": "2026-04-24",
        "latestYear": int(max(x["year"] for x in top_records)),
        "top1LatestShare": latest_row(top1)["share"],
        "top10LatestShare": latest_row(top10)["share"],
        "top001LatestShare": latest_row(top001)["share"],
        "latestGini": latest_row(gini_records)["gini"],
        "averageNetWealthLatest": latest_row(top10)["averageNetWealth"],
    }

    payload = {
        "summary": summary,
        "topShares": top_records,
        "assetComposition": asset_records,
        "ageWealth": age_records,
        "gini": gini_records,
        "growth": growth_records,
    }

    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Wrote {target}")


if __name__ == "__main__":
    main()
