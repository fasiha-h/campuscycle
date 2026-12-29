"""Turn a date, hour and weather reading into the columns the model uses."""
import pandas as pd

# Known before the ride happens, so safe to use. `casual` and `registered` are
# left out on purpose: they add up to `count`, so using them would be leakage.
CATEGORICAL = ["hour_and_day_type", "season", "weather_group"]
NUMERIC = ["temp", "humidity", "windspeed", "months_since_start"]
FEATURES = CATEGORICAL + NUMERIC


def build_features(df: pd.DataFrame) -> pd.DataFrame:
    when = df["datetime"].dt
    return pd.DataFrame(
        {
            # Commuters ride at 8 am on working days but not on Sundays. A linear
            # model cannot discover that alone, so hour and day type are joined.
            "hour_and_day_type": when.hour.astype(str) + "_" + df["workingday"].astype(str),
            "season": df["season"].astype(str),
            # There is only one "heavy rain or snow" hour, so it joins group 3.
            "weather_group": df["weather"].clip(upper=3).astype(str),
            "temp": df["temp"].astype(float),
            "humidity": df["humidity"].astype(float),
            "windspeed": df["windspeed"].astype(float),
            # Captures growth of the service from 2011 to 2012.
            "months_since_start": (when.year - 2011) * 12 + when.month - 1,
        }
    )[FEATURES]
