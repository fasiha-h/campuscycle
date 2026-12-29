"""Clean the Kaggle Bike Sharing Demand data and add time features.

Run from the backend folder:  python -m app.data_pipeline
Input:   data/raw/train.csv
Output:  data/processed/bikes_clean.csv
"""
from pathlib import Path

import numpy as np
import pandas as pd

BACKEND_DIR = Path(__file__).resolve().parents[1]
RAW_FILE = BACKEND_DIR / "data" / "raw" / "train.csv"
CLEAN_FILE = BACKEND_DIR / "data" / "processed" / "bikes_clean.csv"

EXPECTED_COLUMNS = [
    "datetime", "season", "holiday", "workingday", "weather", "temp",
    "atemp", "humidity", "windspeed", "casual", "registered", "count",
]

# Kaggle's own names. Note that its "spring" is January to March.
SEASON_NAMES = {1: "Spring", 2: "Summer", 3: "Fall", 4: "Winter"}
WEATHER_NAMES = {1: "Clear", 2: "Mist", 3: "Light rain or snow", 4: "Heavy rain or snow"}


def load_raw(path: Path = RAW_FILE) -> pd.DataFrame:
    """Read train.csv and stop early if it is not the file we expect."""
    if not path.exists():
        raise FileNotFoundError(f"Put Kaggle's train.csv here first: {path}")
    df = pd.read_csv(path, parse_dates=["datetime"])
    missing = set(EXPECTED_COLUMNS) - set(df.columns)
    if missing:
        raise ValueError(f"Columns missing from {path.name}: {sorted(missing)}")
    return df


def clean(df: pd.DataFrame) -> pd.DataFrame:
    """Remove duplicates and repair sensor readings that cannot be real."""
    df = df.drop_duplicates(subset="datetime").sort_values("datetime").reset_index(drop=True)

    # 1. Humidity of exactly 0% is not physically possible outdoors, so it is a
    #    sensor fault. Fill it from the hours before and after.
    df["humidity"] = df["humidity"].astype(float).replace(0, np.nan)
    df["humidity"] = df["humidity"].interpolate(limit_direction="both").round(0)

    # 2. On one day "feels like" is stuck far below the real temperature.
    #    Estimate it from temp, using a straight line fitted to the good rows.
    faulty = (df["temp"] - df["atemp"]).abs() > 10
    slope, intercept = np.polyfit(df.loc[~faulty, "temp"], df.loc[~faulty, "atemp"], 1)
    df.loc[faulty, "atemp"] = (slope * df.loc[faulty, "temp"] + intercept).round(3)

    # 3. The target must equal its two parts and can never be negative.
    valid = (df["count"] >= 0) & (df["casual"] + df["registered"] == df["count"])
    return df[valid].reset_index(drop=True)


def add_features(df: pd.DataFrame) -> pd.DataFrame:
    """Add calendar columns used by the charts and the model."""
    df = df.copy()
    df["year"] = df["datetime"].dt.year
    df["month"] = df["datetime"].dt.month
    df["hour"] = df["datetime"].dt.hour
    df["weekday"] = df["datetime"].dt.day_of_week  # Monday = 0
    df["season_name"] = df["season"].map(SEASON_NAMES)
    df["weather_name"] = df["weather"].map(WEATHER_NAMES)
    return df


def main() -> None:
    raw = load_raw()
    result = add_features(clean(raw))
    CLEAN_FILE.parent.mkdir(parents=True, exist_ok=True)
    result.to_csv(CLEAN_FILE, index=False, lineterminator="\n")

    print(f"Rows read:               {len(raw):,}")
    print(f"Missing values:          {int(raw.isna().sum().sum())}")
    print(f"Duplicate timestamps:    {int(raw['datetime'].duplicated().sum())}")
    print(f"Humidity faults fixed:   {int((raw['humidity'] == 0).sum())}")
    print(f"Feels-like faults fixed: {int(((raw['temp'] - raw['atemp']).abs() > 10).sum())}")
    print(f"Rows saved:              {len(result):,} -> {CLEAN_FILE.relative_to(BACKEND_DIR)}")


if __name__ == "__main__":
    main()
