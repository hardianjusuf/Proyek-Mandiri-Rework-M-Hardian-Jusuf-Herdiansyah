# Mengelola pembuatan embedding (Gemini Embedding API), penyimpanan indeks FAISS
# beserta metadata JSON per dokumen, dan pencarian kemiripan (cosine similarity).

import json
from pathlib import Path

import faiss
import numpy as np
from google import genai
from google.genai import types

from app.core.config import GEMINI_API_KEY, GEMINI_EMBEDDING_MODEL

BACKEND_DIR = Path(__file__).resolve().parents[3]
FAISS_DIR = BACKEND_DIR / "storage" / "faiss"
BATCH_SIZE = 50  # Batas aman jumlah teks per request embedding

_client: genai.Client | None = None


def get_genai_client() -> genai.Client:
    global _client
    if _client is None:
        if not GEMINI_API_KEY:
            raise ValueError("GEMINI_API_KEY belum diatur di file .env.")
        _client = genai.Client(api_key=GEMINI_API_KEY)
    return _client


def get_index_dir(category: str, document_id: int) -> Path:
    return FAISS_DIR / category / f"doc_{document_id}"


def embed_texts(texts: list[str], *, task_type: str = "RETRIEVAL_DOCUMENT") -> np.ndarray:
    """Mengubah daftar teks menjadi matriks vektor float32 yang sudah dinormalisasi (L2)."""
    if not texts:
        raise ValueError("Daftar teks untuk embedding tidak boleh kosong.")

    client = get_genai_client()
    all_vectors: list[list[float]] = []

    for i in range(0, len(texts), BATCH_SIZE):
        batch = texts[i : i + BATCH_SIZE]
        response = client.models.embed_content(
            model=GEMINI_EMBEDDING_MODEL,
            contents=batch,
            config=types.EmbedContentConfig(task_type=task_type),
        )
        for embedding in response.embeddings:
            all_vectors.append(embedding.values)

    matrix = np.array(all_vectors, dtype="float32")
    faiss.normalize_L2(matrix)  # Normalisasi agar IndexFlatIP = cosine similarity
    return matrix


def build_and_save_index(
    chunks: list[dict],
    *,
    category: str,
    document_id: int,
) -> dict:
    if not chunks:
        raise ValueError("Tidak ada chunk teks yang dapat diindeks.")

    texts = [chunk["text"] for chunk in chunks]
    embeddings = embed_texts(texts, task_type="RETRIEVAL_DOCUMENT")

    dimension = embeddings.shape[1]
    index = faiss.IndexFlatIP(dimension)
    index.add(embeddings)

    target_dir = get_index_dir(category, document_id)
    target_dir.mkdir(parents=True, exist_ok=True)

    index_path = target_dir / "index.faiss"
    metadata_path = target_dir / "metadata.json"

    faiss.write_index(index, str(index_path))
    metadata_path.write_text(
        json.dumps(chunks, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    return {
        "index_dir": str(target_dir.relative_to(BACKEND_DIR)).replace("\\", "/"),
        "total_chunks": len(chunks),
        "dimension": int(dimension),
    }


def search_index(
    query: str,
    *,
    category: str,
    document_id: int,
    top_k: int = 3,
) -> list[dict]:
    target_dir = get_index_dir(category, document_id)
    index_path = target_dir / "index.faiss"
    metadata_path = target_dir / "metadata.json"

    if not index_path.exists() or not metadata_path.exists():
        return []

    index = faiss.read_index(str(index_path))
    chunks = json.loads(metadata_path.read_text(encoding="utf-8"))

    query_vec = embed_texts([query], task_type="RETRIEVAL_QUERY")
    scores, indices = index.search(query_vec, min(top_k, len(chunks)))

    results: list[dict] = []
    for score, idx in zip(scores[0], indices[0]):
        if idx < 0:
            continue
        item = dict(chunks[idx])
        item["score"] = float(score)
        results.append(item)
    return results
