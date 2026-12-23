# Pengujian unit & preview hasil structure-aware chunking:
# - ad_art: 1 chunk = 1 Pasal (dengan metadata Bab)
# - administration: 1 chunk = 1 Bab
# - fallback jika pola BAB/PASAL tidak ditemukan

from pathlib import Path

from app.services.rag.chunker import chunk_pages
from app.services.rag.pdf_loader import extract_pdf_pages


def test_ad_art_chunk_per_pasal():
    sample_pages = [
        {
            "page": 1,
            "text": (
                "BAB I\n"
                "NAMA, WAKTU, DAN KEDUDUKAN\n"
                "Pasal 1\n"
                "Organisasi ini bernama UKM AI Engineering Kampus Gokil.\n"
                "Pasal 2\n"
                "Organisasi ini berkedudukan di kampus."
            ),
        }
    ]

    chunks = chunk_pages(
        sample_pages,
        document_id=1,
        title="AD/ART Test",
        category="ad_art",
    )

    assert len(chunks) == 2, f"Harusnya 2 pasal, dapat {len(chunks)}"
    assert "BAB I" in chunks[0]["section"]
    assert "Pasal 1" in chunks[0]["section"]
    assert "Pasal 2" in chunks[1]["section"]
    print("[PASS] test_ad_art_chunk_per_pasal")


def test_administration_chunk_per_bab():
    sample_pages = [
        {
            "page": 1,
            "text": (
                "BAB I\n"
                "Tata cara penomoran surat keluar.\n"
                "BAB II\n"
                "Prosedur pengarsipan dokumen organisasi."
            ),
        }
    ]

    chunks = chunk_pages(
        sample_pages,
        document_id=2,
        title="Pedoman Administrasi Test",
        category="administration",
    )

    assert len(chunks) == 2, f"Harusnya 2 bab, dapat {len(chunks)}"
    assert "BAB I" in chunks[0]["section"]
    assert "BAB II" in chunks[1]["section"]
    print("[PASS] test_administration_chunk_per_bab")


def preview_real_pdf(category: str):
    """Melihat hasil chunk dari file PDF asli yang ada di storage/knowledge/<category>/."""
    pdf_files = list(Path(f"storage/knowledge/{category}").glob("*.pdf"))
    if not pdf_files:
        print(f"[SKIP] Tidak ada file PDF di storage/knowledge/{category}/")
        return

    pdf_path = pdf_files[0]
    pages = extract_pdf_pages(pdf_path)
    chunks = chunk_pages(
        pages,
        document_id=99,
        title=pdf_path.stem,
        category=category,
    )

    print(f"\n=========================================================\nPreview {category}: {pdf_path.name}")
    print(f"Total halaman: {len(pages)} | Total chunk: {len(chunks)}")
    for c in chunks[:3]:  # tampilkan 3 chunk pertama saja
        print(f"\n--- [{c['section']}] (hal. {c['page']}) ---")
        print(c["text"][:250])


if __name__ == "__main__":
    test_ad_art_chunk_per_pasal()
    test_administration_chunk_per_bab()
    preview_real_pdf("ad_art")
    preview_real_pdf("administration")
