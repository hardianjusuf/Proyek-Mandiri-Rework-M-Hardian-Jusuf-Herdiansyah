# Konfigurasi koneksi database SQLite menggunakan SQLAlchemy: menyiapkan engine,
# session lokal (SessionLocal), Base, model tabel (User), dan dependency get_db().

from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String, create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from app.core.config import settings

connect_args = (
    {"check_same_thread": False}
    if settings.DATABASE_URL.startswith("sqlite")
    else {}
)

engine = create_engine(
    settings.DATABASE_URL,
    connect_args=connect_args,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


# Model tabel users untuk autentikasi dan RBAC (Ketua, Sekretaris, Pengurus)
class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, index=True, nullable=False)
    full_name = Column(String(100), nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(20), nullable=False)  # "ketua", "sekretaris", "pengurus"
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


# Fungsi untuk membuat semua tabel di database jika belum ada
def init_db():
    Base.metadata.create_all(bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

class Document(Base):
    __tablename__ = "documents"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    category = Column(String(50), nullable=False, index=True)  # "ad_art" atau "administration"
    filename = Column(String(255), nullable=False)            # nama file asli yang diunggah
    stored_filename = Column(String(255), nullable=False)     # nama unik di disk
    file_path = Column(String(500), nullable=False)           # path relatif dari backend/
    file_size = Column(Integer, nullable=False, default=0)    # ukuran dalam bytes
    version = Column(Integer, nullable=False, default=1)      # v1, v2, v3, dst. per kategori
    is_active = Column(Boolean, nullable=False, default=False)
    uploaded_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, nullable=False, default=lambda: datetime.now(timezone.utc))

class Letter(Base):
    __tablename__ = "letters"

    id = Column(Integer, primary_key=True, index=True)
    letter_type = Column(String(50), nullable=False, index=True)  # "Surat Masuk" atau "Surat Keluar"
    agenda_number = Column(String(10), nullable=False)            # "001", "002", dst.
    year = Column(String(4), nullable=False, index=True)          # "2026"
    archive_name = Column(String(255), nullable=False)            # "Masuk-001-IX-2026.pdf"

    letter_date = Column(String(20), nullable=False)              # "YYYY-MM-DD"
    received_date = Column(String(20), nullable=True)             # Khusus "Surat Masuk"
    letter_number = Column(String(100), nullable=False)           # Nomor surat asli
    party = Column(String(255), nullable=False)                   # Pengirim / Dikirim kepada
    subject = Column(String(255), nullable=False)                 # Perihal

    filename = Column(String(255), nullable=False)                # Nama file asli saat diunggah
    stored_filename = Column(String(255), nullable=False)         # Nama unik di disk
    file_path = Column(String(500), nullable=False)               # Path relatif file PDF
    file_size = Column(Integer, nullable=False, default=0)

    is_deleted = Column(Boolean, nullable=False, default=False)   # Soft delete agar no. agenda tidak dipakai ulang
    uploaded_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, nullable=False, default=lambda: datetime.now(timezone.utc))
    