import os
import base64
import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone
from pathlib import Path

from dotenv import dotenv_values
import jwt
from fastapi import Depends, HTTPException, Response, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from starlette.requests import HTTPConnection

SECRET_KEY = os.getenv("AUTH_SECRET_KEY") or secrets.token_urlsafe(48)
if len(SECRET_KEY.encode("utf-8")) < 32:
    raise RuntimeError("AUTH_SECRET_KEY doit contenir au moins 32 octets")

ALGORITHM = "HS256"
TOKEN_EXPIRATION_HOURS = 24
HASH_ALGORITHM = "pbkdf2_sha256"
HASH_ITERATIONS = 600_000
bearer_session = HTTPBearer(auto_error=False)
member_cookie = "autosec-member"
web_env = Path(__file__).resolve().parents[2] / "web" / ".env.local"
member_secret = os.getenv("AUTOSEC_SESSION_SECRET") or dotenv_values(web_env).get("AUTOSEC_SESSION_SECRET")


def web_member(connection: HTTPConnection) -> str | None:
    token = connection.cookies.get(member_cookie)
    if not member_secret or len(member_secret.encode()) < 32 or not token or len(token) > 512:
        return None
    try:
        claims = jwt.decode(token, member_secret, algorithms=["HS256"], audience=member_cookie,
                            options={"require": ["sub", "exp", "aud"]})
        return claims["sub"]
    except jwt.PyJWTError:
        return None


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt,
        HASH_ITERATIONS,
    )
    return "$".join(
        (
            HASH_ALGORITHM,
            str(HASH_ITERATIONS),
            base64.b64encode(salt).decode("ascii"),
            base64.b64encode(digest).decode("ascii"),
        )
    )


def verify_password(password: str, hashed_password: str) -> bool:
    try:
        algorithm, iterations, encoded_salt, encoded_digest = hashed_password.split("$")
        if algorithm != HASH_ALGORITHM:
            return False
        salt = base64.b64decode(encoded_salt)
        expected_digest = base64.b64decode(encoded_digest)
        actual_digest = hashlib.pbkdf2_hmac(
            "sha256",
            password.encode("utf-8"),
            salt,
            int(iterations),
        )
        return hmac.compare_digest(actual_digest, expected_digest)
    except (ValueError, TypeError):
        return False


def create_access_token(user_id: int) -> str:
    expires_at = datetime.now(timezone.utc) + timedelta(hours=TOKEN_EXPIRATION_HOURS)
    return jwt.encode(
        {"sub": str(user_id), "exp": expires_at},
        SECRET_KEY,
        algorithm=ALGORITHM,
    )


def decode_access_token(token: str) -> int:
    try:
        payload = jwt.decode(
            token, SECRET_KEY, algorithms=[ALGORITHM], options={"require": ["sub", "exp"]}
        )
        return int(payload["sub"])
    except (jwt.PyJWTError, KeyError, TypeError, ValueError) as error:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session invalide ou expirée",
            headers={"WWW-Authenticate": "Bearer"},
        ) from error


def require_session(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_session),
) -> int:
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Une session API est requise",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return decode_access_token(credentials.credentials)


def require_account(user_id: int, session_user_id: int = Depends(require_session)) -> None:
    if user_id != session_user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Accès refusé")


def require_course_member(
    connection: HTTPConnection,
    response: Response,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_session),
) -> None:
    if web_member(connection) is None:
        require_session(credentials)
    response.headers["Cache-Control"] = "private, no-store"
