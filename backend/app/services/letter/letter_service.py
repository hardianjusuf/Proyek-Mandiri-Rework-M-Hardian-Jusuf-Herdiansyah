import json
import re
import uuid
from datetime import date
from pathlib import Path

import fitz  # PyMuPDF
from fastapi import HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import Letter

STORAGE_BASE_DIR = Path("storage/letters")
INCOMING_DIR = STORAGE_BASE_DIR / "masuk"
OUTGOING_DIR = STORAGE_BASE_DIR / "keluar"

INCOMING_DIR.mkdir(parents=True, exist_ok=True)
OUTGOING_DIR.mkdir(parents=True, exist_ok=True)

ROMAN_MONTHS = [
    "I", "II", "III", "IV", "V", "VI",
    "VII", "VIII", "IX", "X", "XI", "XII",
]

ORG_HEADER_KEYWORD = "unit kegiatan mahasiswa ai engineering kampus gokil"

LETTER_EXTRACTION_PROMPT = """
Ekstrak metadata dari teks surat berbahasa Indonesia berikut.

Aturan penentuan "letter_type":
- "outgoing" (Surat Keluar): WAJIB jika kop surat (bagian atas surat) berisi "Unit Kegiatan Mahasiswa AI Engineering Kampus Gokil".
- "incoming" (Surat Masuk): jika kop surat berasal dari instansi/organisasi lain.
- "unknown": jika kop surat tidak jelas atau tidak dapat dipastikan.

Kembalikan HANYA JSON valid tanpa markdown (tanpa ```json), dengan key persis:
{{
  "letter_type": "incoming" atau "outgoing" atau "unknown",
  "letter_date": "format YYYY-MM-DD jika ada, atau string kosong",
  "letter_number": "nomor surat asli atau string kosong",
  "party": "nama pengirim (jika incoming) atau tujuan/penerima (jika outgoing), atau string kosong",
  "subject": "perihal surat atau string kosong"
}}

Teks surat:
{raw_text}
"""


def extract_text_from_pdf(file_path: Path) -> str:
    """Ekstrak seluruh teks dari file PDF menggunakan PyMuPDF (fitz)."""
    texts = []
    with fitz.open(str(file_path)) as doc:
        for page in doc:
            texts.append(page.get_text("text") or "")
    return "\n".join(texts).strip()


def extract_letter_fields_with_llm(raw_text: str) -> dict:
    """Ekstrak metadata surat menggunakan Gemini API dan validasi kop surat."""
    header_area = raw_text[:600].lower()
    is_our_header = ORG_HEADER_KEYWORD in header_area

    prompt = LETTER_EXTRACTION_PROMPT.format(raw_text=raw_text[:8000])

    try:
        from google import genai

        client = genai.Client(api_key=settings.GEMINI_API_KEY)
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
        )
        text = (response.text or "").strip()
        text = re.sub(r"^```(?:json)?\s*|\s*```$", "", text, flags=re.IGNORECASE).strip()
        data = json.loads(text)

        letter_type = data.get("letter_type", "unknown")
        if is_our_header:
            letter_type = "outgoing"
        elif letter_type not in ("incoming", "outgoing", "unknown"):
            letter_type = "unknown"

        return {
            "letter_type": letter_type,
            "letter_date": data.get("letter_date") or "",
            "received_date": date.today().isoformat() if letter_type == "incoming" else "",
            "letter_number": data.get("letter_number") or "",
            "party": data.get("party") or "",
            "subject": data.get("subject") or "",
            "raw_text_preview": raw_text[:500],
        }
    except Exception:
        fallback_type = "outgoing" if is_our_header else "unknown"
        return {
            "letter_type": fallback_type,
            "letter_date": "",
            "received_date": date.today().isoformat() if fallback_type == "incoming" else "",
            "letter_number": "",
            "party": "",
            "subject": "",
            "raw_text_preview": raw_text[:500],
        }

def extract_agenda_from_letter_number(letter_number: str) -> str:
    """Ambil nomor urut di depan nomor surat, misal '001' dari '001/SK/AIE-KG/XII/2026'."""
    match = re.match(r"^\s*(\d+)", letter_number or "")
    if match:
        return match.group(1).zfill(3)
    return "001"


def generate_agenda_and_archive_name(
    letter_type: str, letter_date: str, letter_number: str
) -> tuple[str, str, str]:
    """Bentuk agenda_number, year, dan archive_name murni dari hasil ekstraksi surat."""
    parts = letter_date.split("-")
    year = parts[0] if len(parts) >= 1 and parts[0].isdigit() else str(date.today().year)
    month_idx = (
        int(parts[1]) - 1
        if len(parts) >= 2 and parts[1].isdigit()
        else date.today().month - 1
    )
    roman_month = ROMAN_MONTHS[month_idx] if 0 <= month_idx < 12 else ROMAN_MONTHS[0]

    # Ambil langsung dari nomor surat hasil ekstraksi, bukan dari hitungan ID/database
    agenda_number = extract_agenda_from_letter_number(letter_number)
    prefix = "Masuk" if letter_type == "Surat Masuk" else "Keluar"

    safe_letter_number = re.sub(r'[\\/*?:"<>|\s]+', "-", letter_number.strip()).strip("-")
    archive_name = f"{prefix}_{safe_letter_number}_{roman_month}_{year}.pdf"

    return agenda_number, year, archive_name


def save_uploaded_letter_pdf(file: UploadFile, letter_type: str) -> tuple[str, Path, int]:
    """Validasi dan simpan file PDF surat ke storage/letters/masuk atau keluar."""
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Format file harus PDF.")

    content = file.file.read()
    if len(content) == 0 or len(content) > 5 * 1024 * 1024:
        raise HTTPException(
            status_code=400,
            detail="File tidak boleh kosong atau melebihi 5 MB.",
        )

    target_dir = INCOMING_DIR if letter_type == "Surat Masuk" else OUTGOING_DIR
    stored_filename = f"{uuid.uuid4().hex}.pdf"
    file_path = target_dir / stored_filename
    file_path.write_bytes(content)
    return stored_filename, file_path, len(content)


def get_letter_by_id(db: Session, letter_id: int) -> Letter:
    """Ambil data arsip surat aktif berdasarkan ID."""
    letter = (
        db.query(Letter)
        .filter(Letter.id == letter_id, Letter.is_deleted == False)
        .first()
    )
    if not letter:
        raise HTTPException(status_code=404, detail="Arsip surat tidak ditemukan.")
    return letter


def resolve_letter_path(letter: Letter) -> Path:
    """Pastikan file PDF fisik masih ada di server."""
    file_path = Path(letter.file_path)
    if not file_path.exists():
        raise HTTPException(
            status_code=404, detail="File PDF surat tidak ditemukan di server."
        )
    return file_path