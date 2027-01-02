"""How weather relates to demand."""
import pandas as pd
from fastapi import APIRouter, Depends

from app.data import Filters
from app.data_pipeline import SEASON_NAMES

router = APIRouter(prefix="/weather", tags=["Weather"])

NUMERIC = ["temp", "atemp", "humidity", "windspeed", "count"]


def band_name(low: int, width: int, unit: str) -> str:
    return "100%" if unit == "%" and low == 100 else f"{low}-{low + width}{unit}"


def average_by_band(df: pd.DataFrame, column: str, width: int, unit: str) -> list[dict]:
    """Group a weather reading into equal bands and average the rentals in each."""
    start = (df[column] // width * width).astype(int)
    grouped = df.groupby(start)["count"].agg(["mean", "size"])
    return [
        {"band": band_name(low, width, unit), "average": round(float(row["mean"]), 1), "hours": int(row["size"])}
        for low, row in grouped.iterrows()
        if row["size"] >= 20  # A few hours are too few to trust.
    ]


@router.get("/conditions")
def conditions(filters: Filters = Depends()):
    grouped = filters.apply().groupby(["weather", "weather_name"])["count"].agg(["mean", "size"])
    return [
        {"condition": name, "average": round(float(row["mean"]), 1), "hours": int(row["size"])}
        for (_, name), row in grouped.iterrows()
    ]


@router.get("/seasons")
def seasons(filters: Filters = Depends()):
    grouped = filters.apply().groupby("season")["count"].agg(["mean", "size"])
    return [
        {"season": SEASON_NAMES[int(i)], "average": round(float(row["mean"]), 1), "hours": int(row["size"])}
        for i, row in grouped.iterrows()
    ]


@router.get("/temperature")
def temperature(filters: Filters = Depends()):
    return average_by_band(filters.apply(), "temp", 5, " °C")


@router.get("/humidity")
def humidity(filters: Filters = Depends()):
    return average_by_band(filters.apply(), "humidity", 10, "%")


@router.get("/wind")
def wind(filters: Filters = Depends()):
    return average_by_band(filters.apply(), "windspeed", 5, "")


@router.get("/correlation")
def correlation(filters: Filters = Depends()):
    """Pearson correlation of each weather reading with rentals (-1 to 1)."""
    values = filters.apply()[NUMERIC].corr()["count"].drop("count").fillna(0).round(2)
    return [{"feature": name, "correlation": float(v)} for name, v in values.items()]
