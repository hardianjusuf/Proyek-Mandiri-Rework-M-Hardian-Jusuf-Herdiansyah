# Logika bisnis autentikasi: memverifikasi kredensial user ke database
# dan menghasilkan access token jika login berhasil.

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import User
from app.core.password import verify_password
from app.core.security import create_access_token


def authenticate_user(db: Session, username: str, password: str) -> dict:
    user = db.query(User).filter(User.username == username.strip()).first()
    if not user or not verify_password(password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Username atau password salah.",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Akun Anda sedang dinonaktifkan.",
        )

    token = create_access_token(user_id=user.id, username=user.username, role=user.role)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user,
    }