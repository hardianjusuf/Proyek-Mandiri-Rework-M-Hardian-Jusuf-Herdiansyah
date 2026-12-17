# HaloMin
**Mau arsip? Mau tanya? HaloMin aja!**

AI-Powered Organizational Administration and Knowledge Assistant.

## Status
Initial UI prototype. All displayed records are synthetic. PDF selection is local only; extraction, persistence, RAG, authentication and Gemini are not implemented. CSS is plain CSS for the starter; Tailwind is a planned option.

## Run locally
From repository root, Python 3.10+:
```sh
python -m venv .venv
```
Windows PowerShell: `.\.venv\Scripts\Activate.ps1` (Linux/macOS: `source .venv/bin/activate`).
```sh
python -m pip install -r backend/requirements.txt
python -m uvicorn backend.app.main:app --reload
```
Open http://127.0.0.1:8000. Health: `/health`.

## Roadmap
1. Prepare dummy letters and permitted AD/ART; benchmark extraction.
2. Implement letter extraction, validation, review, SQLite archive.
3. Implement local embedding, FAISS retrieval and grounded Gemini answers.
4. Evaluate quality, latency, safety and deploy.

Never commit secrets or private documents. Deployment configuration is a starting point, not production security.
