# Mengelola pembuatan embedding (sentence-transformers), penyimpanan indeks FAISS
# beserta metadata JSON per dokumen, dan pencarian kemiripan (similarity search).

import json
from pathlib import Path

import faiss
import numpy as np
from sentence_transformers import SentenceTransformer

BACKEND_DIR = Path(__file__).resolve().parents[3]
FAISS_DIR = BACKEND_DIR / "storage" / "faiss"
MODEL_NAME = "sentence-transformers/all-MiniLM-L6-v2"

_model: SentenceTransformer | None = None


def get_embedding_model() -> SentenceTransformer:
    global _model
    if _model is None:
        _model = SentenceTransformer(MODEL_NAME)
    return _model


def get_index_dir(category: str, document_id: int) -> Path:
    return FAISS_DIR / category / f"doc_{document_id}"


def build_and_save_index(
    chunks: list[dict],
    *,
    category: str,
    document_id: int,
) -> dict:
    if not chunks:
        raise ValueError("Tidak ada chunk teks yang dapat diindeks.")

    model = get_embedding_model()
    texts = [chunk["text"] for chunk in chunks]

    embeddings = model.encode(
        texts,
        convert_to_numpy=True,
        normalize_embeddings=True,
    ).astype("float32")

    dimension = embeddings.shape[1]
    index = faiss.IndexFlatIP(dimension)  # Inner Product + normalized = cosine similarity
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

    model = get_embedding_model()
    query_vec = model.encode(
        [query],
        convert_to_numpy=True,
        normalize_embeddings=True,
    ).astype("float32")

    scores, indices = index.search(query_vec, min(top_k, len(chunks)))

    results: list[dict] = []
    for score, idx in zip(scores[0], indices[0]):
        if idx < 0:
            continue
        item = dict(chunks[idx])
        item["score"] = float(score)
        results.append(item)
    return results
