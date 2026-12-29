"""Load the cleaned data once and apply the dashboard filters to it."""
from dataclasses import dataclass
from datetime import date
from functools import lru_cache

import pandas as pd
from fastapi import HTTPException, Query

from app.data_pipeline import CLEAN_FILE

WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]


@lru_cache
def get_data() -> pd.DataFrame:
    """Read the CSV once. Later calls reuse the copy already in memory."""
    return pd.read_csv(CLEAN_FILE, parse_dates=["datetime"])


@dataclass
class Filters:
    """The four dashboard filters. FastAPI fills these in from the URL."""

    start: date | None = Query(None, description="First day, for example 2011-01-01")
    end: date | None = Query(None, description="Last day, for example 2012-12-19")
    season: int | None = Query(None, ge=1, le=4)
    weather: int | None = Query(None, ge=1, le=4)
    workingday: int | None = Query(None, ge=0, le=1)

    def apply(self) -> pd.DataFrame:
        df = get_data()
        if self.start:
            df = df[df["datetime"] >= pd.Timestamp(self.start)]
        if self.end:
            # Add one day so that every hour of the last day is included.
            df = df[df["datetime"] < pd.Timestamp(self.end) + pd.Timedelta(days=1)]
        for column in ("season", "weather", "workingday"):
            value = getattr(self, column)
            if value is not None:
                df = df[df[column] == value]
        if df.empty:
            raise HTTPException(404, "No records match these filters. Widen the dates or clear a filter.")
        return df
