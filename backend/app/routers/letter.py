import tempfile
from datetime import date
from pathlib import Path
from typing import List, Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.database import Letter, User, get_db
from app.routers.auth import get_current_user
from app.schemas.letter import LetterExtractResponse, LetterResponse
from app.services.letter.letter_service import (
    extract_letter_fields_with_llm,
    extract_text_from_pdf,
    generate_agenda_and_archive_name,
    get_letter_by_id,
    resolve_letter_path,
    save_uploaded_letter_pdf,
)

router = APIRouter(prefix="/api/letters", tags=["Letters"])


def require_roles(allowed_roles: list[str]):
    def role_checker(current_user: User = Depends(get_current_user)):
        if current_user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Anda tidak memiliki akses untuk melakukan aksi ini.",
            )
        return current_user

    return role_checker


@router.post("/extract", response_model=LetterExtractResponse)
def extract_letter(
    file: UploadFile = File(...),
    current_user: User = Depends(require_roles(["ketua", "sekretaris"])),
):
    """Ekstrak metadata surat dari file PDF menggunakan PyMuPDF + Gemini."""
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Format file harus PDF.")

    with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp:
        tmp.write(file.file.read())
        tmp_path = Path(tmp.name)

    try:
        raw_text = extract_text_from_pdf(tmp_path)
    finally:
        if tmp_path.exists():
            tmp_path.unlink()

    result = extract_letter_fields_with_llm(raw_text)
    return LetterExtractResponse(**result)


@router.post("", response_model=LetterResponse)
def archive_letter(
    file: UploadFile = File(...),
    letter_type: Optional[str] = Form(default=None),
    letter_date: Optional[str] = Form(default=None),
    letter_number: Optional[str] = Form(default=None),
    party: Optional[str] = Form(default=None),
    subject: Optional[str] = Form(default=None),
    received_date: Optional[str] = Form(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["ketua", "sekretaris"])),
):
    """Upload PDF surat: ekstrak metadata otomatis (bisa dioverride jika diisi manual) lalu arsipkan."""
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Format file harus PDF.")

    # Helper untuk mengabaikan teks default Swagger ("string") atau kosong
    def clean_input(val: Optional[str]) -> Optional[str]:
        if not val or val.strip().lower() in ("", "string"):
            return None
        return val.strip()

    # 1. Simpan sementara untuk diekstrak dengan PyMuPDF + Gemini
    with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp:
        raw_bytes = file.file.read()
        tmp.write(raw_bytes)
        tmp_path = Path(tmp.name)

    try:
        raw_text = extract_text_from_pdf(tmp_path)
    finally:
        if tmp_path.exists():
            tmp_path.unlink()

    extracted = extract_letter_fields_with_llm(raw_text)

    # 2. Pakai hasil ekstraksi sebagai default (override hanya jika user benar-benar mengisi)
    extracted_type_label = (
        "Surat Keluar" if extracted["letter_type"] == "outgoing" else "Surat Masuk"
    )
    final_type = clean_input(letter_type) or extracted_type_label
    final_date = clean_input(letter_date) or extracted["letter_date"] or date.today().isoformat()
    final_number = clean_input(letter_number) or extracted["letter_number"] or "001"
    final_party = clean_input(party) or extracted["party"] or "-"
    final_subject = clean_input(subject) or extracted["subject"] or "-"
    final_received = (
        clean_input(received_date) or extracted["received_date"] or date.today().isoformat()
        if final_type == "Surat Masuk"
        else None
    )

    # 3. Kembalikan pointer file ke awal lalu simpan ke storage/letters/masuk atau keluar
    file.file.seek(0)
    stored_filename, file_path, file_size = save_uploaded_letter_pdf(file, final_type)

    # 4. Buat agenda_number dan archive_name langsung dari hasil ekstraksi
    agenda_number, year, archive_name = generate_agenda_and_archive_name(
        db, final_type, final_date, final_number
    )

    new_letter = Letter(
        letter_type=final_type,
        agenda_number=agenda_number,
        year=year,
        archive_name=archive_name,
        letter_date=final_date,
        received_date=final_received,
        letter_number=final_number,
        party=final_party,
        subject=final_subject,
        filename=file.filename,
        stored_filename=stored_filename,
        file_path=str(file_path).replace("\\", "/"),
        file_size=file_size,
        uploaded_by=current_user.id,
    )
    db.add(new_letter)
    db.commit()
    db.refresh(new_letter)
    return new_letter


@router.get("", response_model=List[LetterResponse])
def list_letters(
    letter_type: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Ambil semua arsip surat aktif (terbaru di atas)."""
    query = db.query(Letter).filter(Letter.is_deleted == False)
    if letter_type:
        query = query.filter(Letter.letter_type == letter_type)
    return query.order_by(Letter.created_at.desc()).all()


@router.get("/{letter_id}/download")
def download_letter(
    letter_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Download / tampilkan PDF surat dari arsip."""
    letter = get_letter_by_id(db, letter_id)
    file_path = resolve_letter_path(letter)
    return FileResponse(
        path=file_path,
        media_type="application/pdf",
        filename=letter.archive_name,
    )


@router.delete("/{letter_id}")
def delete_letter(
    letter_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["ketua", "sekretaris"])),
):
    """Soft delete agar nomor agenda tidak digunakan ulang."""
    letter = get_letter_by_id(db, letter_id)
    letter.is_deleted = True
    db.commit()
    return {"message": "Arsip surat berhasil dihapus."}


@router.delete("/reset/all")
def reset_all_letters(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["ketua", "sekretaris"])),
):
    """Hard delete seluruh arsip & file fisik, nomor agenda mulai dari 001 lagi."""
    letters = db.query(Letter).all()
    for letter in letters:
        fp = Path(letter.file_path)
        if fp.exists():
            fp.unlink()
        db.delete(letter)
    db.commit()
    return {"message": "Seluruh arsip surat berhasil di-reset."}