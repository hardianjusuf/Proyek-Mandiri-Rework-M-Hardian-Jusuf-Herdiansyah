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

Aturan penentuan field:
*ATURAN KLASIFIKASI letter_type:
- "outgoing": HANYA jika kop surat / pengirim secara eksplisit adalah "AI Engineering Kampus Gokil" atau kode surat "AIE-KG", kampus lain sudah pasti incoming.
- "incoming": Jika kop surat / pengirim berasal dari pihak luar, termasuk:
  ** Instansi pemerintah / Kementerian / Dinas
  ** Universitas, Fakultas, Departemen, Program Studi, atau Biro Kampus
  ** Organisasi lain (BEM, MPM, HMJ, UKM lain, komunitas, perusahaan)
  ** Ada teks "Kepada Yth." / "Yth." yang ditujukan kepada organisasi kita.
- "unknown": HANYA jika teks benar-benar tidak memiliki kop, pengirim, maupun tujuan yang jelas.
- "letter_date": tanggal surat dalam format YYYY-MM-DD (misal "23 Desember 2026" -> "2026-12-23"), atau string kosong.
- "letter_number": isi setelah "Nomor" / "No." (misal "001/SK/AIE-KG/XII/2026"), atau string kosong.
- "party":
  - Jika "incoming": nama instansi/organisasi PENGIRIM yang tertera di kop surat atau tanda tangan.
  - Jika "outgoing": nama instansi/pihak PENERIMA yang tertera setelah "Kepada Yth." / "Yth." / "Kepada".
- "subject": isi lengkap setelah "Perihal" / "Hal" (satu baris/kalimat judul perihal surat), atau string kosong.

Kembalikan HANYA JSON valid tanpa markdown (tanpa ```json), dengan key persis:
{{
  "letter_type": "incoming" atau "outgoing" atau "unknown",
  "letter_date": "",
  "letter_number": "",
  "party": "",
  "subject": ""
}}

Teks surat:
{raw_text}
"""

def extract_fields_with_regex(raw_text: str, letter_type: str) -> dict:
    """Fallback ekstraksi cepat dengan Regex jika LLM tidak mengembalikan field."""
    # Nomor Surat
    number_match = re.search(
        r"(?:Nomor|No\.?)\s*[:]\s*([^\n]+)", raw_text, flags=re.IGNORECASE
    )
    letter_number = number_match.group(1).strip() if number_match else ""

    # Perihal / Hal
    subject_match = re.search(
        r"(?:Perihal|Hal\.?)\s*[:]\s*([^\n]+)", raw_text, flags=re.IGNORECASE
    )
    subject = subject_match.group(1).strip() if subject_match else ""

    # Party (Tujuan untuk Surat Keluar, Pengirim untuk Surat Masuk)
    party = ""
    if letter_type == "outgoing":
        party_match = re.search(
            r"(?:Kepada\s+Yth\.?|Yth\.?)\s*[:]?\s*\n?\s*([^\n]+)",
            raw_text,
            flags=re.IGNORECASE,
        )
        if party_match:
            party = party_match.group(1).strip()
    else:
        # Untuk surat masuk, ambil baris kop surat yang bermakna (abaikan teks logo pendek)
        lines = [line.strip() for line in raw_text.splitlines() if line.strip()]
        header_lines = lines[:10]

        org_keywords = (
            "universitas",
            "fakultas",
            "departemen",
            "program studi",
            "rektorat",
            "dekanat",
            "badan eksekutif",
            "unit kegiatan mahasiswa",
            "bem",
            "ukm",
            "hmj",
            "himpunan mahasiswa",
            "mpm",
            "dpm",
            "kementerian",
        )

        # 1. Prioritaskan baris kop yang mengandung kata kunci kampus/organisasi
        matched_headers = [
            line for line in header_lines
            if len(line) >= 5 and any(kw in line.lower() for kw in org_keywords)
        ]

        if matched_headers:
            # Gabungkan maksimal 2 baris kop utama (mis. Universitas + Fakultas)
            party = " - ".join(matched_headers[:2])
        else:
            # 2. Fallback: ambil baris pertama yang panjangnya minimal 5 karakter
            for line in header_lines:
                if len(line) >= 5:
                    party = line
                    break

    return {
        "letter_number": letter_number,
        "subject": subject,
        "party": party,
    }

def is_our_organization_header(raw_text: str) -> bool:
    """Cek apakah kop surat berasal dari UKM AI Engineering Kampus Gokil (abaikan spasi/enter berlebih)."""
    normalized_header = re.sub(r"\s+", " ", raw_text[:1000]).strip().lower()
    return ORG_HEADER_KEYWORD in normalized_header


def extract_text_from_pdf(file_path: Path) -> str:
    """Ekstrak seluruh teks dari file PDF menggunakan PyMuPDF (fitz)."""
    texts = []
    with fitz.open(str(file_path)) as doc:
        for page in doc:
            texts.append(page.get_text("text") or "")
    return "\n".join(texts).strip()


def extract_letter_fields_with_llm(raw_text: str) -> dict:
    """Ekstrak metadata surat menggunakan Gemini API + validasi kop surat + Regex fallback."""
    is_our_header = is_our_organization_header(raw_text)
    prompt = LETTER_EXTRACTION_PROMPT.format(raw_text=raw_text[:8000])

    try:
        from google import genai

        client = genai.Client(api_key=settings.GEMINI_API_KEY)
        response = client.models.generate_content(
            model=settings.GEMINI_MODEL,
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

        fallback = extract_fields_with_regex(raw_text, letter_type)

        return {
            "letter_type": letter_type,
            "letter_date": data.get("letter_date") or "",
            "received_date": date.today().isoformat() if letter_type == "incoming" else "",
            "letter_number": data.get("letter_number") or fallback["letter_number"],
            "party": data.get("party") or fallback["party"],
            "subject": data.get("subject") or fallback["subject"],
            "raw_text_preview": raw_text[:500],
        }
    except Exception as e:
        print(f"[LETTER EXTRACTION ERROR]: {e}")
        fallback_type = "outgoing" if is_our_header else "incoming"
        fallback = extract_fields_with_regex(raw_text, fallback_type)
        return {
            "letter_type": fallback_type,
            "letter_date": "",
            "received_date": date.today().isoformat() if fallback_type == "incoming" else "",
            "letter_number": fallback["letter_number"],
            "party": fallback["party"],
            "subject": fallback["subject"],
            "raw_text_preview": raw_text[:500],
        }

def extract_agenda_from_letter_number(letter_number: str) -> str:
    """Ambil nomor urut di depan nomor surat, misal '001' dari '001/SK/AIE-KG/XII/2026'."""
    match = re.match(r"^\s*(\d+)", letter_number or "")
    if match:
        return match.group(1).zfill(3)
    return "001"

def get_next_incoming_agenda_number(db: Session, year: str) -> str:
    """Cari nomor agenda terkecil yang kosong HANYA dari Surat Masuk aktif."""
    active_letters = (
        db.query(Letter.agenda_number)
        .filter(
            Letter.letter_type == "Surat Masuk", 
            Letter.year == year,
            Letter.is_deleted == False,
        )
        .all()
    )

    used_numbers = set()
    for (num_str,) in active_letters:
        if num_str and num_str.isdigit():
            used_numbers.add(int(num_str))

    candidate = 1
    while candidate in used_numbers:
        candidate += 1

    return str(candidate).zfill(3)


def generate_agenda_and_archive_name(
    db: Session, letter_type: str, letter_date: str, letter_number: str
) -> tuple[str, str, str]:
    """Bentuk agenda_number, year, dan archive_name sesuai aturan Masuk vs Keluar."""
    parts = letter_date.split("-")
    year = parts[0] if len(parts) >= 1 and parts[0].isdigit() else str(date.today().year)
    month_idx = (
        int(parts[1]) - 1
        if len(parts) >= 2 and parts[1].isdigit()
        else date.today().month - 1
    )
    roman_month = ROMAN_MONTHS[month_idx] if 0 <= month_idx < 12 else ROMAN_MONTHS[0]

    if letter_type == "Surat Masuk":
        agenda_number = get_next_incoming_agenda_number(db, year)
        archive_name = f"Masuk-{agenda_number}-{roman_month}-{year}.pdf"
    else:
        agenda_number = extract_agenda_from_letter_number(letter_number)
        safe_letter_number = re.sub(r'[\\/*?:"<>|\s]+', "-", letter_number.strip()).strip("-")
        archive_name = f"Keluar_{safe_letter_number}_{roman_month}_{year}.pdf"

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