# Logika bisnis manajemen dokumen pengetahuan: validasi & simpan PDF ke disk,
# pencatatan metadata ke SQLite, versioning otomatis, serta aktivasi dokumen.

from pathlib import Path
from uuid import uuid4

from fastapi import HTTPException, UploadFile, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.database import Document

ALLOWED_CATEGORIES = {"ad_art", "administration"}
BACKEND_DIR = Path(__file__).resolve().parents[3]
KNOWLEDGE_DIR = BACKEND_DIR / "storage" / "knowledge"


def _ensure_category_dir(category: str) -> Path:
    if category not in ALLOWED_CATEGORIES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Kategori tidak valid. Gunakan 'ad_art' atau 'administration'.",
        )
    target_dir = KNOWLEDGE_DIR / category
    target_dir.mkdir(parents=True, exist_ok=True)
    return target_dir


async def upload_document(
    db: Session,
    *,
    title: str,
    category: str,
    file: UploadFile,
    uploaded_by: int,
    activate: bool = True,
) -> Document:
    target_dir = _ensure_category_dir(category)

    original_name = (file.filename or "").strip()
    if not original_name.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Hanya file berformat PDF yang diperbolehkan.",
        )

    content = await file.read()
    if not content:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File PDF kosong.",
        )

    max_version = (
        db.query(func.max(Document.version))
        .filter(Document.category == category)
        .scalar()
        or 0
    )
    next_version = max_version + 1

    stored_filename = f"{category}_v{next_version}_{uuid4().hex[:8]}.pdf"
    absolute_path = target_dir / stored_filename
    absolute_path.write_bytes(content)

    if activate:
        db.query(Document).filter(
            Document.category == category,
            Document.is_active.is_(True),
        ).update({"is_active": False})

    doc = Document(
        title=title.strip() or original_name,
        category=category,
        filename=original_name,
        stored_filename=stored_filename,
        file_path=str(absolute_path.relative_to(BACKEND_DIR)).replace("\\", "/"),
        file_size=len(content),
        version=next_version,
        is_active=activate,
        uploaded_by=uploaded_by,
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)
    return doc


def list_documents(
    db: Session,
    *,
    category: str | None = None,
    active_only: bool = False,
) -> list[Document]:
    query = db.query(Document)
    if category:
        if category not in ALLOWED_CATEGORIES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Kategori tidak valid.",
            )
        query = query.filter(Document.category == category)
    if active_only:
        query = query.filter(Document.is_active.is_(True))
    return query.order_by(Document.category.asc(), Document.version.desc()).all()


def get_document_by_id(db: Session, document_id: int) -> Document:
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Dokumen tidak ditemukan.",
        )
    return doc


def activate_document(db: Session, document_id: int) -> Document:
    doc = get_document_by_id(db, document_id)
    db.query(Document).filter(
        Document.category == doc.category,
        Document.is_active.is_(True),
    ).update({"is_active": False})

    doc.is_active = True
    db.commit()
    db.refresh(doc)
    return doc


def resolve_document_path(doc: Document) -> Path:
    file_path = BACKEND_DIR / doc.file_path
    if not file_path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="File fisik dokumen tidak ditemukan di server.",
        )
    return file_path
