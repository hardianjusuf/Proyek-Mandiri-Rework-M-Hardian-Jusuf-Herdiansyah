# Pengujian end-to-end langsung menggunakan file PDF asli (ad_art & administration):
# PDF -> Extract -> Chunk (Pasal/BAB) -> Embedding -> FAISS -> Search Test.

from pathlib import Path

from app.services.rag.chunker import chunk_pages
from app.services.rag.pdf_loader import extract_pdf_pages
from app.services.rag.vector_store import build_and_save_index, search_index


def test_real_pdf_pipeline(category: str, document_id: int, sample_query: str):
    pdf_files = list(Path(f"storage/knowledge/{category}").glob("*.pdf"))
    if not pdf_files:
        print(f"[SKIP] Tidak ada file PDF di storage/knowledge/{category}/")
        return

    pdf_path = pdf_files[0]
    print(f"\n=== [{category.upper()}] {pdf_path.name} ===")

    # 1. Extract & Chunk
    pages = extract_pdf_pages(pdf_path)
    chunks = chunk_pages(
        pages,
        document_id=document_id,
        title=pdf_path.stem,
        category=category,
    )
    print(f"Halaman: {len(pages)} | Total chunk: {len(chunks)}")

    # 2. Build embedding & simpan ke storage/faiss/<category>/doc_<id>/
    info = build_and_save_index(
        chunks,
        category=category,
        document_id=document_id,
    )
    print(f"Indeks tersimpan di: {info['index_dir']} (dim={info['dimension']})")

    # 3. Uji similarity search
    hits = search_index(
        sample_query,
        category=category,
        document_id=document_id,
        top_k=3,
    )
    print(f"Query: '{sample_query}'")
    for i, h in enumerate(hits, start=1):
        snippet = h["text"].replace("\n", " ")[:120]
        print(f"  {i}. [{h['section']}] (hal. {h['page']}) score={h['score']:.4f} | {snippet}...")


if __name__ == "__main__":
    test_real_pdf_pipeline(
        category="ad_art",
        document_id=1,
        sample_query="Apa nama organisasi?",
    )
    test_real_pdf_pipeline(
        category="administration",
        document_id=2,
        sample_query="Bagaimana format surat masuk?",
    )
