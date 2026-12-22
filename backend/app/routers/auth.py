# Router endpoint autentikasi: login untuk mendapatkan access token
# dan endpoint /me untuk mengecek profil serta role user yang sedang login.

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import User, get_db
from app.core.security import get_current_user
from app.schemas.auth import LoginRequest, LoginResponse, UserResponse
from app.services.auth_service import authenticate_user

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post("/login", response_model=LoginResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    return authenticate_user(db, username=payload.username, password=payload.password)


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user
