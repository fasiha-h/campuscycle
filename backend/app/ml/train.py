"""Train and evaluate the demand model.

Run from the backend folder:  python -m app.ml.train
Creates models/demand_model.joblib and models/metrics.json
"""
import json

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer, TransformedTargetRegressor
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

from app.data import get_data
from app.data_pipeline import BACKEND_DIR
from app.ml.features import CATEGORICAL, NUMERIC, build_features

MODEL_FILE = BACKEND_DIR / "models" / "demand_model.joblib"
METRICS_FILE = BACKEND_DIR / "models" / "metrics.json"


def make_model(log_target: bool = False):
    """One-hot encode categories, scale numbers, then fit a straight-line model."""
    prepare = ColumnTransformer(
        [
            ("categories", OneHotEncoder(handle_unknown="ignore"), CATEGORICAL),
            ("numbers", StandardScaler(), NUMERIC),
        ]
    )
    model = make_pipeline(prepare, LinearRegression())
    if log_target:
        return TransformedTargetRegressor(model, func=np.log1p, inverse_func=np.expm1)
    return model


def scores(actual, predicted) -> dict:
    predicted = np.clip(predicted, 0, None)  # Rentals cannot be negative.
    return {
        "mae": round(float(mean_absolute_error(actual, predicted)), 1),
        "rmse": round(float(mean_squared_error(actual, predicted) ** 0.5), 1),
        "r2": round(float(r2_score(actual, predicted)), 3),
    }


def baseline_predict(train: pd.DataFrame, test: pd.DataFrame) -> np.ndarray:
    """The simple rule to beat: the past average for this hour and day type."""
    averages = train.groupby(["workingday", "hour"])["count"].mean().rename("guess")
    return test.join(averages, on=["workingday", "hour"])["guess"].to_numpy()


def split_by_date(df: pd.DataFrame):
    """Oldest 60% of days to train, next 20% to choose a model, last 20% to test."""
    day = df["datetime"].dt.normalize()
    days = np.sort(day.unique())
    first_validation, first_test = days[int(len(days) * 0.6)], days[int(len(days) * 0.8)]
    return df[day < first_validation], df[(day >= first_validation) & (day < first_test)], df[day >= first_test]


def main() -> None:
    df = get_data()
    train, validation, test = split_by_date(df)

    # Step 1: choose between two versions using the validation days only.
    choices = {}
    for name, log_target in {"linear": False, "linear_log_target": True}.items():
        model = make_model(log_target).fit(build_features(train), train["count"])
        choices[name] = scores(validation["count"], model.predict(build_features(validation)))
    chosen = min(choices, key=lambda name: choices[name]["rmse"])

    # Step 2: retrain on train + validation, then score once on the unseen test days.
    history = pd.concat([train, validation])
    model = make_model(chosen == "linear_log_target").fit(build_features(history), history["count"])
    predicted = np.clip(model.predict(build_features(test)), 0, None)
    other = make_model(chosen != "linear_log_target").fit(build_features(history), history["count"])

    results = test[["datetime", "hour", "count"]].assign(predicted=predicted)
    by_hour = results.groupby("hour")[["count", "predicted"]].mean().round(1)
    metrics = {
        "model": "Linear Regression" + (" (log target)" if chosen == "linear_log_target" else ""),
        "train_period": [str(history["datetime"].min().date()), str(history["datetime"].max().date())],
        "test_period": [str(test["datetime"].min().date()), str(test["datetime"].max().date())],
        "train_rows": len(history),
        "test_rows": len(test),
        "test": scores(test["count"], predicted),
        "baseline": scores(test["count"], baseline_predict(history, test)),
        "validation": choices,
        "not_chosen_on_test": scores(test["count"], other.predict(build_features(test))),
        "average_bias": round(float((predicted - test["count"]).mean()), 1),
        "by_hour": [
            {"hour": int(h), "actual": float(r["count"]), "predicted": float(r["predicted"])}
            for h, r in by_hour.iterrows()
        ],
    }

    # Step 3: the saved model learns from every row. The scores above stay honest
    # because they were measured before this step.
    final = make_model(chosen == "linear_log_target").fit(build_features(df), df["count"])
    MODEL_FILE.parent.mkdir(exist_ok=True)
    joblib.dump(final, MODEL_FILE)
    METRICS_FILE.write_text(json.dumps(metrics, indent=2) + "\n", encoding="utf-8", newline="\n")
    print(json.dumps({k: v for k, v in metrics.items() if k != "by_hour"}, indent=2))


if __name__ == "__main__":
    main()
