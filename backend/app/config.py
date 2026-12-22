from __future__ import annotations

import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

UPLOAD_DIR = BASE_DIR / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


class Settings:
    def __init__(self) -> None:
        self.database_url: str = os.getenv(
            "DATABASE_URL", f"sqlite:///{BASE_DIR / 'meetmind.db'}"
        )
        # Normalize postgres:// to postgresql:// for SQLAlchemy 2.0
        if self.database_url.startswith("postgres://"):
            self.database_url = self.database_url.replace(
                "postgres://", "postgresql://", 1
            )
        self.secret_key: str = os.getenv(
            "SECRET_KEY", "meetmind-dev-secret-change-in-production-2026"
        )
        raw_origins = os.getenv(
            "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
        )
        self.cors_origins: list[str] = [
            o.strip() for o in raw_origins.split(",") if o.strip()
        ]
        self.ai_provider: str = os.getenv("AI_PROVIDER", "auto").lower()
        self.openai_api_key: str = os.getenv("OPENAI_API_KEY", "").strip()
        self.openai_model: str = os.getenv("OPENAI_MODEL", "gpt-4o-mini").strip()
        self.gemini_api_key: str = os.getenv("GEMINI_API_KEY", "").strip()
        self.gemini_model: str = os.getenv("GEMINI_MODEL", "gemini-2.0-flash").strip()
        self.whisper_mode: str = os.getenv("WHISPER_MODE", "auto").lower()
        self.whisper_model: str = os.getenv("WHISPER_MODEL", "base").strip()
        self.max_upload_mb: int = int(os.getenv("MAX_UPLOAD_MB", "50"))
        self.max_upload_bytes: int = self.max_upload_mb * 1024 * 1024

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
            if api_available:
                backend = "openai_whisper_api"
            elif local_faster:
                backend = "faster_whisper"
            elif local_openai:
                backend = "openai_whisper_local"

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
