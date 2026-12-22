# Utilitas keamanan password: mengacak (hash) password dengan salt acak
# dan memverifikasi kecocokan password saat pengguna login.

import hashlib
import hmac
import secrets


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    derived = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt.encode("utf-8"),
        n=2**14,
        r=8,
        p=1,
    )
    return f"{salt}${derived.hex()}"


def verify_password(plain_password: str, password_hash: str) -> bool:
    try:
        salt, stored_hex = password_hash.split("$", 1)
    except ValueError:
        return False

    derived = hashlib.scrypt(
        plain_password.encode("utf-8"),
        salt=salt.encode("utf-8"),
        n=2**14,
        r=8,
        p=1,
    )
    return hmac.compare_digest(derived.hex(), stored_hex)