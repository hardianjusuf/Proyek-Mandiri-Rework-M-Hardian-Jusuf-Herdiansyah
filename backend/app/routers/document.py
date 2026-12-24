# Router endpoint manajemen dokumen pengetahuan (AD/ART & Pedoman Administrasi)
# dengan pembatasan hak akses berbasis role (RBAC).

from pathlib import Path
from fastapi import APIRouter, Depends, File, Form, Query, UploadFile, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.database import User, get_db
from app.core.security import get_current_user, require_roles
from app.schemas.document import DocumentCategory, DocumentResponse
from app.services.document.document_service import (
    activate_document,
    get_document_by_id,
    list_documents,
    resolve_document_path,
    upload_document,
)
from app.services.rag.ingestion_service import ingest_document  # mengimpor fungsi ingestion untuk dipanggil di endpoint

router = APIRouter(prefix="/api/documents", tags=["Documents"])


@router.post("/upload", response_model=DocumentResponse)
async def upload_knowledge_document(
    title: str = Form(...),
    category: DocumentCategory = Form(...),
    activate: bool = Form(True),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["ketua", "sekretaris"])),
):
    return await upload_document(
        db,
        title=title,
        category=category,
        file=file,
        uploaded_by=current_user.id,
        activate=activate,
    )


@router.get("", response_model=list[DocumentResponse])
def get_knowledge_documents(
    category: DocumentCategory | None = Query(default=None),
    active_only: bool = Query(default=False),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Pengurus hanya boleh melihat dokumen yang sedang aktif
    effective_active_only = True if current_user.role == "pengurus" else active_only
    return list_documents(db, category=category, active_only=effective_active_only)


@router.patch("/{document_id}/activate", response_model=DocumentResponse)
def set_active_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["ketua", "sekretaris"])),
):
    return activate_document(db, document_id)

# endpoint untuk download document
@router.get("/{document_id}/download")
def download_knowledge_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    doc = get_document_by_id(db, document_id)
    file_path = resolve_document_path(doc)
    return FileResponse(
        path=file_path,
        media_type="application/pdf",
        filename=doc.filename,
    )


# endpoint untuk hapus document
@router.delete("/{document_id}")
def delete_knowledge_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["ketua", "sekretaris"])),
):
    doc = get_document_by_id(db, document_id)
    if doc.is_active:
        raise HTTPException(
            status_code=400,
            detail="Nonaktifkan dokumen terlebih dahulu sebelum menghapus.",
        )

    file_path = resolve_document_path(doc)
    if file_path.exists():
        file_path.unlink()

    db.delete(doc)
    db.commit()
    return {"message": "Dokumen berhasil dihapus."}


# Endpoint untuk menjalankan pipeline ingestion (ekstrak PDF -> chunking -> embedding -> FAISS) per dokumen
@router.post("/{document_id}/ingest")
def run_document_ingestion(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["ketua", "sekretaris"])),
):
    # Menjalankan pipeline ingestion (ekstrak PDF -> chunking -> embedding -> FAISS) untuk dokumen tertentu
    return ingest_document(db, document_id)