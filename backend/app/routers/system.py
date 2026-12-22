from __future__ import annotations

from fastapi import APIRouter

from app.config import settings
from app.services.sample_data import SAMPLE_TRANSCRIPTS

router = APIRouter(prefix="/api", tags=["System"])


@router.get("/health")
def health():
    return {
        "status": "ok",
        "service": "MinuteXAI Backend",
        "database": settings.db_dialect(),
    }


@router.get("/system/status")
def system_status():
    active_llm = settings.detect_active_llm()
    whisper = settings.detect_whisper_status()
    return {
        "active_llm_engine": active_llm,
        "openai_configured": bool(settings.openai_api_key),
        "openai_model": settings.openai_model,
        "gemini_configured": bool(settings.gemini_api_key),
        "gemini_model": settings.gemini_model,
        "whisper": whisper,
        "database_dialect": settings.db_dialect(),
        "max_upload_mb": settings.max_upload_mb,
        "demo_mode_available": True,
        "accuracy_guardrails": [
            "Never invent decisions, tasks, owners, or deadlines",
            "Distinguish explicit decisions from AI interpretations",
            "Label interpretations as 'Suggested interpretation – needs confirmation'",
            "Normalize missing owners to 'Owner not specified'",
            "Normalize missing deadlines to 'Deadline not specified'",
            "Ground every extracted item to an exact transcript segment reference",
            "Flag low-confidence or unverified items as 'Needs Review'",
            "Never auto-confirm AI suggestions",
        ],
    }


@router.get("/samples")
def list_samples():
    return SAMPLE_TRANSCRIPTS
