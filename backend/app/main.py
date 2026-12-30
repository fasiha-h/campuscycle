"""CampusCycle API. Run from the backend folder:  uvicorn app.main:app --reload"""
import importlib
import os
import pkgutil

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import routers
from app.data import get_data

load_dotenv()

app = FastAPI(
    title="CampusCycle API",
    description="Bicycle demand analytics, predictions and a knowledge assistant.",
    version="1.0.0",
)

# Browsers block calls from other websites unless the API allows them (CORS).
allowed = os.getenv("FRONTEND_URLS", "http://localhost:5173")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[url.strip().rstrip("/") for url in allowed.split(",") if url.strip()],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

# Every file in app/routers that defines `router` is added automatically, so
# two people can add endpoints without both editing this file.
for module_info in pkgutil.iter_modules(routers.__path__):
    module = importlib.import_module(f"app.routers.{module_info.name}")
    app.include_router(module.router)


@app.get("/health", tags=["Status"])
def health():
    """Used by Render, and by us, to check that the API is running."""
    return {"status": "ok", "records": len(get_data())}
