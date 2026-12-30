"""Answer questions about numbers by calculating them from the dataset.

A language model may invent totals, so exact figures never come from RAG.
"""
import json
import re

from app.data import MONTHS, get_data
from app.data_pipeline import SEASON_NAMES
from app.ml.train import METRICS_FILE

DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
MONTH_PATTERN = (
    r"\b(january|february|march|april|june|july|august|september|october|november|december|"
    r"(?<=in )may|(?<=of )may|may(?= 20\d\d))\b"  # "May" is also an ordinary word
)

# "Why" and "how should" questions need an explanation, so documents answer them.
ASKS_FOR_REASON = re.compile(r"\b(why|should|explain|reason|how (do|does|did|can)|what (does|do)|what (is|are) an? )")
ASKS_FOR_NUMBER = re.compile(
    r"\b(how many|how much|how accurate|total|average|percent\w*|share|which|when|busiest|quietest|"
    r"highest|lowest|most|least|peak|compare|accuracy|mae|rmse|r2|what (hour|time|month|season|day))\b"
)
CANNOT_CALCULATE = (
    "I can calculate figures by hour, month, season or year. "
    "For a single date, use the search box and filters on the Explore data page."
)


def narrow(df, q: str):
    """Keep only the year, month, season or hour named in the question."""
    labels = []
    hour = re.search(r"\b(\d{1,2})\s*(am|pm)\b", q)
    if hour and 1 <= int(hour[1]) <= 12:
        value = int(hour[1]) % 12 + (12 if hour[2] == "pm" else 0)
        df, q = df[df["hour"] == value], q.replace(hour[0], "")
        labels.append(f"at {value:02d}:00")
    for number, name in SEASON_NAMES.items():
        if re.search(rf"\b{name.lower()}\b", q):
            df = df[df["season"] == number]
            labels.append(f"in {name.lower()}")
            break
    month = re.search(MONTH_PATTERN, q)
    if month:
        number = MONTHS.index(month[0][:3].title()) + 1
        df = df[df["month"] == number]
        labels.append(f"in {month[0].title()}")
    year = re.search(r"\b(20\d\d)\b", q)
    if year:
        df, q = df[df["year"] == int(year[0])], q.replace(year[0], "")
        labels.append(year[0] if month else f"in {year[0]}")  # "in July 2012"
    has_other_numbers = bool(re.search(r"\d", q.replace("r2", "")))
    return df, " ".join(labels), has_other_numbers


def ranked(df, column: str, name_of, label: str) -> str:
    """Describe the highest and lowest group, for example the busiest month."""
    averages = df.groupby(column)["count"].mean().sort_values(ascending=False)
    where = f" {label}" if label else ""
    return (
        f"{name_of(averages.index[0])} is the busiest{where}, with an average of {averages.iloc[0]:.0f} rentals "
        f"per hour. {name_of(averages.index[-1])} is the quietest, with {averages.iloc[-1]:.0f}."
    )


def model_scores() -> str:
    metrics = json.loads(METRICS_FILE.read_text(encoding="utf-8"))
    test, base = metrics["test"], metrics["baseline"]
    return (
        f"On unseen days from {metrics['test_period'][0]} to {metrics['test_period'][1]}, the model has an MAE of "
        f"{test['mae']}, an RMSE of {test['rmse']} and an R² of {test['r2']}. The simple baseline has an MAE of "
        f"{base['mae']}, an RMSE of {base['rmse']} and an R² of {base['r2']}."
    )


def calculate(question: str) -> str | None:
    """Return a calculated answer, or None when documents should answer instead."""
    q = question.lower()
    if ASKS_FOR_REASON.search(q) or not ASKS_FOR_NUMBER.search(q):
        return None

    def has(*words: str) -> bool:
        return any(re.search(rf"\b{word}", q) for word in words)

    if has("model", "mae", "rmse", "r2", "accura", "baseline"):
        return model_scores()
    if not has("rent", "ride", "bike", "bicycle", "demand", "busiest", "quietest", "peak", "casual", "registered"):
        return None

    df, label, has_other_numbers = narrow(get_data(), q)
    if has_other_numbers or df.empty:
        return CANNOT_CALCULATE
    where = f" {label}" if label else ""

    if has("casual", "registered"):
        registered, casual = df["registered"].sum(), df["casual"].sum()
        share = registered / (registered + casual) * 100
        return (
            f"Registered riders made {registered:,} rentals ({share:.1f}%){where} and casual riders made "
            f"{casual:,} ({100 - share:.1f}%)."
        )
    if has("weather", "rain", "snow", "mist", "clear") and not has("rider"):
        averages = df.groupby(["weather", "weather_name"])["count"].agg(["mean", "size"]).reset_index()
        parts = [f"{r['weather_name'].lower()} {r['mean']:.0f} (from {r['size']:,} hours)" for _, r in averages.iterrows()]
        return f"Average rentals per hour{where}: " + "; ".join(parts) + ". Groups with few hours are not reliable."
    if has("working", "weekend", "holiday"):
        averages = df.groupby("workingday")["count"].mean().to_dict()
        parts = [f"{'working days' if k else 'weekends and holidays'} {v:.0f}" for k, v in averages.items()]
        return f"Average rentals per hour{where}: " + "; ".join(parts) + ". The busy hours also differ between them."
    if has("month"):
        return ranked(df, "month", lambda m: MONTHS[m - 1], label)
    if has("season"):
        return ranked(df, "season", lambda s: SEASON_NAMES[s], label) + " Here, spring means January to March."
    if has("weekday", "day of the week", "which day", "what day"):
        return ranked(df, "weekday", lambda d: DAYS[d], label)
    if has("which hour", "what hour", "what time", "when", "peak", "busiest", "quietest"):
        return ranked(df, "hour", lambda h: f"{h:02d}:00", label)
    if has("which year"):
        return ranked(df, "year", str, label)
    if has("how many", "how much", "total", "average"):
        days = df["datetime"].dt.date.nunique()
        return (
            f"The dataset contains {df['count'].sum():,} rentals{where} across {days} days, "
            f"an average of {df['count'].mean():.0f} per hour. It only covers days 1 to 19 of each month."
        )
    return None
