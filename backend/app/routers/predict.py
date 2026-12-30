"""Demand predictions, the scenario simulator and model scores."""
import json
from datetime import date
from functools import lru_cache

import joblib
import numpy as np
import pandas as pd
from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.data import get_data
from app.ml.features import build_features
from app.ml.train import METRICS_FILE, MODEL_FILE

router = APIRouter(tags=["Predictions"])


class Scenario(BaseModel):
    """Conditions chosen by the user. The date stays inside the period the model
    learned from, because its growth trend is not reliable outside it."""

    day: date = Field(ge=date(2011, 1, 1), le=date(2012, 12, 31))
    hour: int = Field(17, ge=0, le=23)
    weather: int = Field(1, ge=1, le=4)
    temp: float = Field(20, ge=-10, le=45)
    humidity: float = Field(60, ge=0, le=100)
    windspeed: float = Field(12, ge=0, le=60)
    holiday: bool = False

    @property
    def workingday(self) -> int:
        return int(self.day.weekday() < 5 and not self.holiday)


class Comparison(BaseModel):
    a: Scenario
    b: Scenario


@lru_cache
def get_model():
    return joblib.load(MODEL_FILE)


@lru_cache
def get_metrics() -> dict:
    return json.loads(METRICS_FILE.read_text(encoding="utf-8"))


def estimate(scenario: Scenario, hours: list[int]) -> list[int]:
    """Predict rentals for one scenario at one or more hours."""
    rows = pd.DataFrame(
        {
            "datetime": [pd.Timestamp(scenario.day) + pd.Timedelta(hours=h) for h in hours],
            "season": (scenario.day.month - 1) // 3 + 1,  # Same rule as the dataset
            "workingday": scenario.workingday,
            "weather": scenario.weather,
            "temp": scenario.temp,
            "humidity": scenario.humidity,
            "windspeed": scenario.windspeed,
        }
    )
    values = get_model().predict(build_features(rows))
    return [int(round(v)) for v in np.clip(values, 0, None)]


@router.post("/predict")
def predict(scenario: Scenario):
    prediction = estimate(scenario, [scenario.hour])[0]
    error = get_metrics()["test"]["mae"]
    df = get_data()
    similar = df[(df["hour"] == scenario.hour) & (df["workingday"] == scenario.workingday)]
    return {
        "prediction": prediction,
        "low": max(0, round(prediction - error)),
        "high": round(prediction + error),
        "past_average": round(float(similar["count"].mean()), 1),
        "day_type": "Working day" if scenario.workingday else "Weekend or holiday",
        "note": "A model estimate from 2011-2012 data, not a live forecast. "
        "The range is the average test error, not a guarantee.",
    }


@router.post("/simulate")
def simulate(scenarios: Comparison):
    """Compare two scenarios across all 24 hours."""
    hours = list(range(24))
    a, b = estimate(scenarios.a, hours), estimate(scenarios.b, hours)
    return {
        "hours": [{"hour": h, "a": a[h], "b": b[h]} for h in hours],
        "total_a": sum(a),
        "total_b": sum(b),
        "change_percent": round((sum(b) - sum(a)) / sum(a) * 100, 1) if sum(a) else None,
    }


@router.get("/model/metrics")
def model_metrics():
    return get_metrics()
