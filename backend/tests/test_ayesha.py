"""Tests for weather, records and the knowledge assistant (Ayesha)."""
import pytest
from fastapi.testclient import TestClient
from langchain_core.language_models import FakeListChatModel

from app.data import get_data
from app.main import app
from app.rag import chain

client = TestClient(app)


@pytest.fixture(autouse=True)
def no_language_model(monkeypatch):
    """Tests must not need an API key or the internet."""
    monkeypatch.delenv("GROQ_API_KEY", raising=False)


def ask(question):
    return client.post("/ask", json={"question": question}).json()


@pytest.mark.parametrize("path", ["conditions", "seasons", "temperature", "humidity", "wind", "correlation"])
def test_weather_endpoints(path):
    assert len(client.get(f"/weather/{path}").json()) >= 4


def test_clear_weather_beats_light_rain():
    averages = {row["condition"]: row["average"] for row in client.get("/weather/conditions").json()}
    assert averages["Clear"] > averages["Light rain or snow"]


def test_records_are_sorted_and_paged():
    page = client.get("/records", params={"sort": "count", "descending": True, "size": 5}).json()
    counts = [row["count"] for row in page["rows"]]
    assert len(counts) == 5
    assert counts == sorted(counts, reverse=True)
    assert counts[0] == get_data()["count"].max()


def test_record_search():
    assert client.get("/records", params={"search": "2012-06-13"}).json()["total"] == 24
    assert client.get("/records", params={"search": "no such text"}).json()["total"] == 0


def test_concept_question_uses_documents():
    result = ask("What is rebalancing?")
    assert result["method"] == "quoted"
    assert result["sources"][0]["section"] == "Rebalancing"
    assert "[1]" in result["answer"]


def test_number_question_is_calculated():
    result = ask("How many rentals in total?")
    assert result["method"] == "calculated"
    assert f"{get_data()['count'].sum():,}" in result["answer"]


def test_year_and_month_are_respected():
    df = get_data()
    expected = df[(df["year"] == 2012) & (df["month"] == 7)]["count"].sum()
    assert f"{expected:,}" in ask("How many rentals in July 2012?")["answer"]


@pytest.mark.parametrize("question", ["What is the best pizza recipe?", "Who won the cricket world cup?"])
def test_unrelated_question_has_no_evidence(question):
    result = ask(question)
    assert result["enough_evidence"] is False
    assert result["sources"] == []


def test_language_model_answer_keeps_sources():
    result = chain.ask("What is rebalancing?", llm=FakeListChatModel(responses=["Moving bikes [1]."]))
    assert result["method"] == "generated"
    assert result["sources"]


def test_language_model_failure_falls_back(monkeypatch):
    def broken(_):
        raise RuntimeError("service unavailable")

    monkeypatch.setattr(chain, "get_llm", lambda: broken)
    assert ask("What is rebalancing?")["method"] == "quoted"
