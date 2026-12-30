"""The knowledge assistant endpoint."""
from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.rag.chain import ask

router = APIRouter(tags=["Assistant"])


class Question(BaseModel):
    question: str = Field(min_length=3, max_length=300)


@router.post("/ask")
def ask_assistant(body: Question):
    return ask(body.question)
