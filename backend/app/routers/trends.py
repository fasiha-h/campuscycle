"""Demand over time: by hour, weekday, month and hour of the week."""
from fastapi import APIRouter, Depends

from app.data import MONTHS, WEEKDAYS, Filters

router = APIRouter(prefix="/trends", tags=["Trends"])


@router.get("/hourly")
def hourly(filters: Filters = Depends()):
    """Average rentals for each hour, split into working and non-working days."""
    df = filters.apply()
    overall = df.groupby("hour")["count"].mean()
    working = df[df["workingday"] == 1].groupby("hour")["count"].mean()
    free = df[df["workingday"] == 0].groupby("hour")["count"].mean()

    def value(series, hour):
        return round(float(series[hour]), 1) if hour in series.index else None

    return [
        {"hour": h, "all": value(overall, h), "working": value(working, h), "non_working": value(free, h)}
        for h in range(24)
    ]


@router.get("/weekday")
def weekday(filters: Filters = Depends()):
    """Average rentals per hour for each weekday, split by rider type."""
    grouped = filters.apply().groupby("weekday")[["casual", "registered", "count"]].mean().round(1)
    return [
        {"weekday": WEEKDAYS[int(i)], "casual": row["casual"], "registered": row["registered"], "average": row["count"]}
        for i, row in grouped.iterrows()
    ]


@router.get("/monthly")
def monthly(filters: Filters = Depends()):
    """Average rentals per hour for each month. An average is used because the
    dataset only holds days 1 to 19, so monthly totals would mislead."""
    grouped = filters.apply().groupby(["year", "month"])["count"].agg(["mean", "sum"])
    return [
        {"month": f"{MONTHS[m - 1]} {y}", "average": round(float(row["mean"]), 1), "total": int(row["sum"])}
        for (y, m), row in grouped.iterrows()
    ]


@router.get("/heatmap")
def heatmap(filters: Filters = Depends()):
    """Average rentals for each weekday and hour."""
    grouped = filters.apply().groupby(["weekday", "hour"])["count"].mean().round(1)
    return [
        {"weekday": WEEKDAYS[int(d)], "hour": int(h), "average": float(v)} for (d, h), v in grouped.items()
    ]
