from __future__ import annotations

import logging
import os
from pathlib import Path

from dotenv import load_dotenv

logger = logging.getLogger(__name__)

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

UPLOAD_DIR = BASE_DIR / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

_INSECURE_DEFAULT_SECRETS = {
    "",
    "meetmind-dev-secret-change-in-production-2026",
    "change-me",
    "secret",
}


def _normalize_database_url(raw_url: str) -> str:
    url = raw_url.strip()
    if url.startswith("postgres://"):
        url = url.replace("postgres://", "postgresql://", 1)
    # Prefer psycopg v3 driver when installed and caller supplied generic postgresql://
    if url.startswith("postgresql://"):
        try:
            import psycopg  # noqa: F401

            url = url.replace("postgresql://", "postgresql+psycopg://", 1)
        except Exception:
            pass
    return url


def _parse_bool(val: str | None, default: bool = False) -> bool:
    if val is None or val.strip() == "":
        return default
    return val.strip().lower() in {"1", "true", "yes", "on"}


class Settings:
    def __init__(self) -> None:
        self.app_env: str = os.getenv("APP_ENV", "development").strip().lower()
        self.database_url: str = _normalize_database_url(
            os.getenv("DATABASE_URL", f"sqlite:///{BASE_DIR / 'meetmind.db'}")
        )
        self.secret_key: str = os.getenv(
            "SECRET_KEY", "meetmind-dev-secret-change-in-production-2026"
        ).strip()
        if self.app_env == "production" and (
            self.secret_key in _INSECURE_DEFAULT_SECRETS or len(self.secret_key) < 32
        ):
            raise RuntimeError(
                "SECRET_KEY must be set to a strong random string (min 32 chars) in production."
            )
        if self.secret_key in _INSECURE_DEFAULT_SECRETS:
            logger.warning(
                "Using default development SECRET_KEY. Set a strong SECRET_KEY in backend/.env before production."
            )

        self.require_auth: bool = _parse_bool(
            os.getenv("REQUIRE_AUTH"),
            default=(self.app_env == "production"),
        )
        self.rate_limit_enabled: bool = _parse_bool(
            os.getenv("RATE_LIMIT_ENABLED"),
            default=True,
        )

        raw_origins = os.getenv(
            "CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173,http://localhost:8000,http://127.0.0.1:8000",
        )
        # Never allow wildcard "*" CORS origins
        self.cors_origins: list[str] = [
            o.strip().rstrip("/")
            for o in raw_origins.split(",")
            if o.strip() and o.strip() != "*"
        ]

        self.ai_provider: str = os.getenv("AI_PROVIDER", "auto").lower()
        self.openai_api_key: str = os.getenv("OPENAI_API_KEY", "").strip()
        self.openai_model: str = os.getenv("OPENAI_MODEL", "gpt-4o-mini").strip()
        self.gemini_api_key: str = os.getenv("GEMINI_API_KEY", "").strip()
        self.gemini_model: str = os.getenv("GEMINI_MODEL", "gemini-2.0-flash").strip()
        self.whisper_mode: str = os.getenv("WHISPER_MODE", "auto").lower()
        self.whisper_model: str = os.getenv("WHISPER_MODEL", "tiny").strip()
        self.whisper_api_model: str = os.getenv("OPENAI_TRANSCRIPTION_MODEL", "whisper-1").strip()
        self.max_upload_mb: int = int(os.getenv("MAX_UPLOAD_MB", "50"))
        self.max_upload_bytes: int = self.max_upload_mb * 1024 * 1024
        self.max_transcript_chars: int = int(os.getenv("MAX_TRANSCRIPT_CHARS", "200000"))

    def detect_active_llm(self) -> str:
        if self.ai_provider == "openai" and self.openai_api_key:
            return "openai"
        if self.ai_provider == "gemini" and self.gemini_api_key:
            return "gemini"
        if self.ai_provider == "auto":
            if self.openai_api_key:
                return "openai"
            if self.gemini_api_key:
                return "gemini"
        return "nlp_local"

    def detect_whisper_status(self) -> dict:
        local_faster = False
        local_openai = False
        try:
            import faster_whisper  # noqa: F401

            local_faster = True
        except Exception:
            pass
        try:
            import whisper  # noqa: F401

            local_openai = True
        except Exception:
            pass

        api_available = bool(self.openai_api_key)
        available = api_available or local_faster or local_openai
        backend = None
        if self.whisper_mode == "openai_api" and api_available:
            backend = "openai_whisper_api"
        elif self.whisper_mode == "local" and (local_faster or local_openai):
            backend = "faster_whisper" if local_faster else "openai_whisper_local"
        elif self.whisper_mode == "auto":
            # Prefer installed local Whisper (free, offline, no API credits required)
            if local_faster:
                backend = "faster_whisper"
            elif local_openai:
                backend = "openai_whisper_local"
            elif api_available:
                backend = "openai_whisper_api"

        return {
            "available": available,
            "backend": backend,
            "openai_api_configured": api_available,
            "local_faster_whisper": local_faster,
            "local_openai_whisper": local_openai,
        }

    def db_dialect(self) -> str:
        if self.database_url.startswith("postgresql"):
            return "postgresql"
        return "sqlite"


settings = Settings()
