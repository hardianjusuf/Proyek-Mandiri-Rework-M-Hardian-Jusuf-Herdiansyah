# Mengekstrak teks dari file PDF per halaman menggunakan PyMuPDF (fitz)
# sambil menjaga metadata nomor halaman untuk sitasi sumber.

from pathlib import Path
import fitz  # PyMuPDF


def extract_pdf_pages(file_path: Path) -> list[dict]:
    pages: list[dict] = []
    with fitz.open(file_path) as pdf:
        for index, page in enumerate(pdf, start=1):
            text = page.get_text("text").strip()
            if text:
                pages.append({
                    "page": index,
                    "text": text,
                })
    return pages
