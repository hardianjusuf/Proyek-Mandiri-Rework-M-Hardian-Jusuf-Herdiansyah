# Pemotongan dokumen berbasis struktur (structure-aware chunking):
# - ad_art: 1 chunk = 1 Pasal (dengan metadata Bab yang menaunginya)
# - administration: 1 chunk = 1 Bab

import re

BAB_PATTERN = re.compile(r"(?im)^(BAB\s+[IVXLCDM\d]+\b[^\n]*)$")
PASAL_PATTERN = re.compile(r"(?im)^(Pasal\s+\d+\b[^\n]*)$")


def _join_pages_with_map(pages: list[dict]) -> str:
    """Menggabungkan seluruh halaman dengan penanda tipis agar urutan Bab/Pasal tidak terputus."""
    parts = []
    for p in pages:
        cleaned = re.sub(r"\r\n?", "\n", p["text"]).strip()
        if cleaned:
            parts.append(f"\n[[PAGE:{p['page']}]]\n{cleaned}")
    return "\n".join(parts)


def _extract_first_page(text: str) -> int:
    match = re.search(r"\[\[PAGE:(\d+)\]\]", text)
    return int(match.group(1)) if match else 1


def _strip_page_markers(text: str) -> str:
    return re.sub(r"\[\[PAGE:\d+\]\]\s*", "", text).strip()


def _chunk_ad_art(
    full_text: str,
    *,
    document_id: int,
    title: str,
    category: str,
) -> list[dict]:
    chunks: list[dict] = []
    current_bab = "Umum"

    # Pisahkan berdasarkan heading BAB atau PASAL sambil mempertahankan teks heading-nya
    splitter = re.compile(r"(?im)^(BAB\s+[IVXLCDM\d]+\b[^\n]*|Pasal\s+\d+\b[^\n]*)$")
    parts = splitter.split(full_text)

    i = 1
    while i < len(parts):
        heading = parts[i].strip()
        body = parts[i + 1] if i + 1 < len(parts) else ""
        i += 2

        if BAB_PATTERN.match(heading):
            current_bab = _strip_page_markers(heading)
            continue

        if PASAL_PATTERN.match(heading):
            page_num = _extract_first_page(body)
            clean_body = _strip_page_markers(body)
            content = f"{current_bab}\n{heading}\n{clean_body}".strip()
            chunks.append({
                "document_id": document_id,
                "title": title,
                "category": category,
                "section": f"{current_bab} - {heading}",
                "page": page_num,
                "text": content,
            })

    return chunks


def _chunk_administration(
    full_text: str,
    *,
    document_id: int,
    title: str,
    category: str,
) -> list[dict]:
    chunks: list[dict] = []
    parts = BAB_PATTERN.split(full_text)

    i = 1
    while i < len(parts):
        heading = _strip_page_markers(parts[i])
        body = parts[i + 1] if i + 1 < len(parts) else ""
        i += 2

        page_num = _extract_first_page(body)
        clean_body = _strip_page_markers(body)
        content = f"{heading}\n{clean_body}".strip()
        chunks.append({
            "document_id": document_id,
            "title": title,
            "category": category,
            "section": heading,
            "page": page_num,
            "text": content,
        })

    return chunks


def chunk_pages(
    pages: list[dict],
    *,
    document_id: int,
    title: str,
    category: str,
) -> list[dict]:
    full_text = _join_pages_with_map(pages)

    if category == "ad_art":
        chunks = _chunk_ad_art(
            full_text,
            document_id=document_id,
            title=title,
            category=category,
        )
    elif category == "administration":
        chunks = _chunk_administration(
            full_text,
            document_id=document_id,
            title=title,
            category=category,
        )
    else:
        chunks = []

    # Fallback jika struktur BAB/PASAL tidak terdeteksi di PDF
    if not chunks:
        for p in pages:
            text = p["text"].strip()
            if text:
                chunks.append({
                    "document_id": document_id,
                    "title": title,
                    "category": category,
                    "section": f"Halaman {p['page']}",
                    "page": p["page"],
                    "text": text,
                })

    return chunks
