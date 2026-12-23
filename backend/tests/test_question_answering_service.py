# Pengujian end-to-end RAG QA Service (Retrieval dari FAISS + Generate Gemini LLM).

from app.core.database import SessionLocal
from app.services.rag.question_answering_service import answer_question


def run_qa_test(label: str, question: str, category: str | None = None, top_k: int = 4):
    db = SessionLocal()
    try:
        print(f"\n=== [{label}] ===")
        print(f"Q: {question} (category={category})")

        result = answer_question(db, question, category=category, top_k=top_k)

        print("\nA:")
        print(result["answer"])

        print("\nSumber:")
        if not result["sources"]:
            print("  (tidak ada sumber)")
        for i, src in enumerate(result["sources"], start=1):
            print(
                f"  {i}. [{src['category']}] {src['title']} | "
                f"{src['section']} (hal. {src['page']}) | score={src['score']}"
            )
    finally:
        db.close()


if __name__ == "__main__":
    run_qa_test(
        label="TEST AD/ART",
        question="Apa nama dan tujuan organisasi?",
        category="ad_art",
    )
    run_qa_test(
        label="TEST ADMINISTRASI",
        question="Bagaimana tata cara atau format surat?",
        category="administration",
    )
    run_qa_test(
        label="TEST GABUNGAN",
        question="Apa saja syarat menjadi pengurus atau anggota?",
        category=None,
    )
    