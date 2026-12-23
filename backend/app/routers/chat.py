# Endpoint REST API untuk RAG Chatbot HaloMin AI.

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.database import User, get_db
from app.core.security import get_current_user
from app.services.rag.question_answering_service import answer_question

router = APIRouter(prefix="/api/chat", tags=["Chat"])


class ChatRequest(BaseModel):
    question: str = Field(..., min_length=1, examples=["Kapan organisasi ini didirikan?"])


class SourceItem(BaseModel):
    document_id: int | None = None
    title: str | None = None
    category: str | None = None
    section: str | None = None
    page: int | None = None
    score: float


class ChatResponse(BaseModel):
    answer: str
    sources: list[SourceItem]


@router.post("", response_model=ChatResponse)
def chat_with_halomin(
    payload: ChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return answer_question(
            db,
            payload.question,
            category=None,  # Otomatis cari di semua dokumen aktif
            top_k=3,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc