"""Headline numbers (KPIs) for the dashboard."""
from fastapi import APIRouter, Depends

from app.data import WEEKDAYS, Filters

router = APIRouter(tags=["Summary"])


@router.get("/kpis")
def kpis(filters: Filters = Depends()):
    df = filters.apply()
    by_hour = df.groupby("hour")["count"].mean()
    by_weekday = df.groupby("weekday")["count"].mean()
    days = df["datetime"].dt.date.nunique()
    total = int(df["count"].sum())
    return {
        "total_rentals": total,
        "average_per_hour": round(float(df["count"].mean()), 1),
        "average_per_day": round(total / days, 1),
        "peak_hour": int(by_hour.idxmax()),
        "peak_hour_average": round(float(by_hour.max()), 1),
        "busiest_weekday": WEEKDAYS[int(by_weekday.idxmax())],
        "registered_share": round(float(df["registered"].sum() / max(total, 1) * 100), 1),
        "first_day": df["datetime"].min().date().isoformat(),
        "last_day": df["datetime"].max().date().isoformat(),
        "days": days,
        "records": len(df),
    }
