from pathlib import Path
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
app = FastAPI(title='HaloMin', version='0.1.0')
@app.get('/health')
def health():
    return {'status': 'ok', 'mode': 'prototype'}
app.mount('/', StaticFiles(directory=Path(__file__).resolve().parents[2] / 'frontend', html=True), name='frontend')
