from pathlib import Path
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from app.core.database import init_db
from app.routers.auth import router as auth_router
from app.routers.auth import router as auth_router
from app.routers.document import router as document_router
from app.routers import chat, letter

app = FastAPI(title='HaloMin', version='0.1.0')

init_db()

@app.get('/health')
def health():
    return {'status': 'ok', 'mode': 'prototype'}

# Daftarkan router API di atas app.mount('/') agar tidak tertimpa frontend
app.include_router(auth_router)
app.include_router(document_router)
app.include_router(chat.router)
app.include_router(letter.router)


# Baris ini yang membuat frontend langsung tampil saat membuka http://127.0.0.1:8000/
# StaticFiles melayani file HTML/CSS/JS dari folder 'frontend/' (naik 2 folder dari main.py yang berarti ke root project).
# html=True membuat file 'index.html' otomatis dibuka di alamat root ('/').
app.mount('/', StaticFiles(directory=Path(__file__).resolve().parents[2] / 'frontend', html=True), name='frontend')

