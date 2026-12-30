"""Tests for the data pipeline, KPIs, trends and predictions (Fasiha)."""
import pytest
from fastapi.testclient import TestClient

from app.data import get_data
from app.main import app
from app.routers import rides

client = TestClient(app)
SCENARIO = {"day": "2012-06-13", "hour": 17, "weather": 1, "temp": 26, "humidity": 50, "windspeed": 10}


def test_cleaned_data_is_valid():
    df = get_data()
    assert df["datetime"].is_unique
    assert df.isna().sum().sum() == 0
    assert df["humidity"].min() > 0
    assert (df["casual"] + df["registered"] == df["count"]).all()


def test_health():
    assert client.get("/health").json()["status"] == "ok"


def test_kpis_match_the_data():
    assert client.get("/kpis").json()["total_rentals"] == get_data()["count"].sum()


def test_filters_change_the_result():
    winter = client.get("/kpis", params={"season": 1}).json()
    assert 0 < winter["total_rentals"] < client.get("/kpis").json()["total_rentals"]


def test_end_date_includes_the_whole_day():
    one_day = client.get("/kpis", params={"start": "2012-06-13", "end": "2012-06-13"}).json()
    assert one_day["records"] == 24


def test_empty_filter_gives_a_clear_message():
    response = client.get("/kpis", params={"start": "2020-01-01"})
    assert response.status_code == 404
    assert "No records" in response.json()["detail"]


@pytest.mark.parametrize("path, rows", [("hourly", 24), ("weekday", 7), ("monthly", 24), ("heatmap", 168)])
def test_trends(path, rows):
    assert len(client.get(f"/trends/{path}").json()) == rows


def test_prediction_is_sensible():
    evening = client.post("/predict", json=SCENARIO).json()
    night = client.post("/predict", json={**SCENARIO, "hour": 3}).json()
    assert evening["prediction"] > night["prediction"] >= 0


def test_holiday_is_not_a_working_day():
    assert client.post("/predict", json={**SCENARIO, "holiday": True}).json()["day_type"] == "Weekend or holiday"


def test_impossible_input_is_rejected():
    assert client.post("/predict", json={**SCENARIO, "humidity": 150}).status_code == 422
    assert client.post("/predict", json={**SCENARIO, "day": "2030-01-01"}).status_code == 422


def test_rain_lowers_simulated_demand():
    result = client.post("/simulate", json={"a": SCENARIO, "b": {**SCENARIO, "weather": 3}}).json()
    assert len(result["hours"]) == 24
    assert result["total_b"] < result["total_a"]


def test_model_beats_the_baseline():
    metrics = client.get("/model/metrics").json()
    assert metrics["test"]["rmse"] < metrics["baseline"]["rmse"]


@pytest.fixture
def fleet():
    rides.reset()
    yield
    rides.reset()


def bikes(station):
    return {row["id"]: row["bikes"] for row in client.get("/stations").json()}[station]


def test_full_ride_moves_one_bike(fleet):
    gate, library = bikes("gate"), bikes("library")
    ride = client.post("/rides", json={"station": "gate"}).json()
    assert ride["status"] == "reserved"
    assert bikes("gate") == gate - 1
    assert client.post(f"/rides/{ride['id']}/start").json()["status"] == "active"
    done = client.post(f"/rides/{ride['id']}/return", json={"station": "library"}).json()
    assert done["status"] == "returned"
    assert bikes("library") == library + 1


def test_cancelled_reservation_gives_the_bike_back(fleet):
    before = bikes("gate")
    ride = client.post("/rides", json={"station": "gate"}).json()
    client.post(f"/rides/{ride['id']}/cancel")
    assert bikes("gate") == before
    assert client.post(f"/rides/{ride['id']}/start").status_code == 409


def test_empty_station_is_refused(fleet):
    assert client.post("/rides", json={"station": "sports"}).status_code == 409


def test_old_reservation_expires(fleet, monkeypatch):
    before = bikes("gate")
    client.post("/rides", json={"station": "gate"})
    later = rides.time.time() + rides.HOLD_SECONDS + 1
    monkeypatch.setattr(rides.time, "time", lambda: later)
    assert bikes("gate") == before
