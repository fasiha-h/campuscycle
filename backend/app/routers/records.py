"""The searchable, sortable table of hourly records."""
from typing import Literal

from fastapi import APIRouter, Depends, Query

from app.data import Filters

router = APIRouter(tags=["Records"])

COLUMNS = [
    "datetime", "season_name", "weather_name", "workingday", "temp",
    "humidity", "windspeed", "casual", "registered", "count",
]
SortColumn = Literal["datetime", "temp", "humidity", "windspeed", "casual", "registered", "count"]


@router.get("/records")
def records(
    filters: Filters = Depends(),
    search: str = Query("", max_length=50, description="Part of a date, season or weather name"),
    sort: SortColumn = "datetime",
    descending: bool = False,
    page: int = Query(1, ge=1),
    size: int = Query(15, ge=1, le=100),
):
    df = filters.apply()[COLUMNS]
    df = df.assign(datetime=df["datetime"].dt.strftime("%Y-%m-%d %H:%M"))
    if search.strip():
        text = df["datetime"] + " " + df["season_name"] + " " + df["weather_name"]
        df = df[text.str.contains(search.strip(), case=False, regex=False)]
    df = df.sort_values(sort, ascending=not descending, kind="stable")
    first = (page - 1) * size
    return {"total": len(df), "page": page, "size": size, "rows": df.iloc[first : first + size].to_dict("records")}
