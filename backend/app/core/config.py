# Konfigurasi utama aplikasi HaloMin AI: memuat environment variable dari backend/.env
# dan menentukan path absolut database SQLite (backend/halomin.db).

import os

from dotenv import load_dotenv
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


load_dotenv()
# Konfigurasi Gemini API (LLM & Embedding) dari file .env
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "")
GEMINI_EMBEDDING_MODEL = os.getenv("GEMINI_EMBEDDING_MODEL", "")

# backend/app/core/config.py -> parent[0]=core, parent[1]=app, parent[2]=backend
BASE_DIR = Path(__file__).resolve().parents[2]
DEFAULT_DB_PATH = BASE_DIR / "halomin.db"

class Settings(BaseSettings):
    APP_NAME: str = "HaloMin AI"
    DATABASE_URL: str = f"sqlite:///{DEFAULT_DB_PATH.as_posix()}"
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str 
    GEMINI_EMBEDDING_MODEL: str 

    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

settings = Settings()