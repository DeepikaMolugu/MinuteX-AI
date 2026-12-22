from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Response
from app.config import settings
from app.database import check_db_health
from app.services.sample_data import SAMPLE_TRANSCRIPTS

router = APIRouter(prefix="/api", tags=["System"])


@router.get("/health")
def health(response: Response):
    db_ok = check_db_health()
    if not db_ok:
        response.status_code = 503
    return {
        "status": "ok" if db_ok else "degraded",
        "service": "MinuteXAI Backend",
        "database": settings.db_dialect(),
        "database_connected": db_ok,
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
        "require_auth": settings.require_auth,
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
