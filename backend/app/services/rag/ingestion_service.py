# Orkestrator pipeline ingestion untuk satu dokumen:
# Ambil metadata dari DB -> ekstrak PDF -> chunking (Pasal/BAB) -> embedding & simpan FAISS.

from pathlib import Path
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import Document
from app.services.rag.chunker import chunk_pages
from app.services.rag.pdf_loader import extract_pdf_pages
from app.services.rag.vector_store import build_and_save_index

BACKEND_DIR = Path(__file__).resolve().parents[3]


def ingest_document(db: Session, document_id: int) -> dict:
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Dokumen dengan ID {document_id} tidak ditemukan.",
        )

    pdf_path = BACKEND_DIR / doc.file_path
    if not pdf_path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"File fisik PDF tidak ditemukan di: {doc.file_path}",
        )

    pages = extract_pdf_pages(pdf_path)
    if not pages:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Tidak ada teks yang berhasil diekstrak dari PDF.",
        )

    chunks = chunk_pages(
        pages,
        document_id=doc.id,
        title=doc.title,
        category=doc.category,
    )

    index_info = build_and_save_index(
        chunks,
        category=doc.category,
        document_id=doc.id,
    )

    return {
        "document_id": doc.id,
        "title": doc.title,
        "category": doc.category,
        "version": doc.version,
        "total_pages": len(pages),
        "total_chunks": index_info["total_chunks"],
        "dimension": index_info["dimension"],
        "index_dir": index_info["index_dir"],
        "status": "ingested",
    }
