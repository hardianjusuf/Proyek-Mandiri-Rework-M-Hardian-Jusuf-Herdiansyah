# Layanan tanya jawab RAG (Retrieval-Augmented Generation):
# Ambil dokumen aktif dari DB -> cari chunk relevan di FAISS -> susun prompt ->
# generate jawaban via Gemini LLM lengkap dengan sitasi sumber.

from sqlalchemy.orm import Session

from app.core.config import GEMINI_MODEL
from app.core.database import Document
from app.services.rag.vector_store import get_genai_client, search_index

SYSTEM_INSTRUCTION = """
Kamu adalah HaloMin, asisten administrasi resmi untuk UKM AI Engineering Kampus Gokil.
Tugasmu adalah menjawab pertanyaan pengurus berdasarkan potongan dokumen resmi (AD/ART dan Pedoman Administrasi) yang diberikan pada bagian KONTEKS.

Aturan wajib:
1. Jawab HANYA berdasarkan informasi yang tertulis di dalam KONTEKS. Jangan mengarang aturan atau menambahkan asumsi di luar dokumen.
2. Jika jawaban tidak ditemukan atau tidak cukup jelas di dalam KONTEKS, katakan dengan jujur bahwa informasi tersebut belum ditemukan di dokumen resmi yang aktif.
3. Gunakan bahasa Indonesia yang jelas, sopan, ringkas, dan terstruktur (pakai poin jika perlu).
4. Sebutkan rujukan bagian dokumen (misalnya BAB/Pasal dan halaman) yang mendukung jawabanmu.
""".strip()


def _get_active_documents(db: Session, category: str | None = None) -> list[Document]:
    query = db.query(Document).filter(Document.is_active == True)  # noqa: E712
    if category:
        query = query.filter(Document.category == category)
    return query.all()


def _build_context_text(chunks: list[dict]) -> str:
    blocks: list[str] = []
    for i, c in enumerate(chunks, start=1):
        blocks.append(
            f"[Sumber {i}]\n"
            f"Dokumen: {c.get('title', '-')}\n"
            f"Kategori: {c.get('category', '-')}\n"
            f"Bagian: {c.get('section', '-')}\n"
            f"Halaman: {c.get('page', '-')}\n"
            f"Isi:\n{c.get('text', '')}"
        )
    return "\n\n---\n\n".join(blocks)


def answer_question(
    db: Session,
    question: str,
    *,
    category: str | None = None,
    top_k: int = 4,
) -> dict:
    clean_question = question.strip()
    if not clean_question:
        raise ValueError("Pertanyaan tidak boleh kosong.")

    active_docs = _get_active_documents(db, category=category)
    if not active_docs:
        return {
            "answer": "Belum ada dokumen resmi aktif yang tersedia untuk dicari. Silakan hubungi Ketua atau Sekretaris.",
            "sources": [],
        }

    # Cari chunk relevan di setiap dokumen aktif
    all_hits: list[dict] = []
    for doc in active_docs:
        hits = search_index(
            clean_question,
            category=doc.category,
            document_id=doc.id,
            top_k=top_k,
        )
        all_hits.extend(hits)

    if not all_hits:
        return {
            "answer": "Indeks pencarian untuk dokumen aktif belum tersedia. Pastikan dokumen sudah di-ingest terlebih dahulu.",
            "sources": [],
        }

    # Urutkan dari skor cosine similarity tertinggi & ambil top_k terbaik
    all_hits.sort(key=lambda x: x.get("score", 0.0), reverse=True)
    selected_chunks = all_hits[:top_k]

    context_text = _build_context_text(selected_chunks)
    prompt = (
        f"KONTEKS DOKUMEN:\n{context_text}\n\n"
        f"PERTANYAAN PENGGUNA:\n{clean_question}\n\n"
        f"JAWABAN:"
    )

    client = get_genai_client()
    response = client.models.generate_content(
        model=GEMINI_MODEL,
        contents=prompt,
        config={
            "system_instruction": SYSTEM_INSTRUCTION,
            "temperature": 0.2,
        },
    )

    answer_text = (response.text or "").strip() or (
        "Maaf, saya tidak dapat menghasilkan jawaban saat ini."
    )

    sources = [
        {
            "document_id": c.get("document_id"),
            "title": c.get("title"),
            "category": c.get("category"),
            "section": c.get("section"),
            "page": c.get("page"),
            "score": round(float(c.get("score", 0.0)), 4),
        }
        for c in selected_chunks
    ]

    return {
        "answer": answer_text,
        "sources": sources,
    }