# Skrip pengisi data awal (seed) untuk memasukkan 3 akun demo HaloMin AI
# (ketua, sekretaris, pengurus) ke dalam backend/halomin.db.

from app.core.database import SessionLocal, User, init_db
from app.core.password import hash_password

DEMO_USERS = [
    {
        "username": "ketua",
        "full_name": "Ketua Umum UKM AIEG",
        "password": "demo123",
        "role": "ketua",
    },
    {
        "username": "sekretaris",
        "full_name": "Sekretaris Umum UKM AIEG",
        "password": "demo123",
        "role": "sekretaris",
    },
    {
        "username": "pengurus",
        "full_name": "Pengurus UKM AIEG",
        "password": "demo123",
        "role": "pengurus",
    },
]


def seed_users():
    init_db()
    db = SessionLocal()
    try:
        created = 0
        for data in DEMO_USERS:
            exists = db.query(User).filter(User.username == data["username"]).first()
            if not exists:
                user = User(
                    username=data["username"],
                    full_name=data["full_name"],
                    password_hash=hash_password(data["password"]),
                    role=data["role"],
                    is_active=True,
                )
                db.add(user)
                created += 1
        db.commit()
        print(f"Seed selesai. Akun baru dibuat: {created}")
    finally:
        db.close()


if __name__ == "__main__":
    seed_users()