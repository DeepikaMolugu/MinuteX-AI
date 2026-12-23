from __future__ import annotations

import os
import sys
from pathlib import Path
from unittest.mock import MagicMock, patch

os.environ["DATABASE_URL"] = "sqlite:////tmp/test_minutexai_prod.db"
BACKEND_ROOT = Path(__file__).resolve().parent.parent
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

import pytest
from fastapi.testclient import TestClient

from app.config import Settings, _normalize_database_url, settings
from app.database import Base, check_db_health, engine, ensure_schema_migrations
from app.main import app
from app.security import rate_limiter
from app.services.analysis_engine import _clean_task_title, analyze_transcript
from app.services.sample_data import SAMPLE_TRANSCRIPTS


@pytest.fixture(autouse=True)
def clean_state():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    ensure_schema_migrations()
    rate_limiter.reset()
    orig_req_auth = settings.require_auth
    orig_rl = settings.rate_limit_enabled
    settings.require_auth = False
    settings.rate_limit_enabled = True
    yield
    settings.require_auth = orig_req_auth
    settings.rate_limit_enabled = orig_rl


@pytest.fixture
def client():
    with TestClient(app) as c:
        yield c


def _signup_and_token(client: TestClient, name: str, email: str) -> str:
    r = client.post(
        "/api/auth/signup",
        json={"full_name": name, "email": email, "password": "StrongPassword123"},
    )
    assert r.status_code == 201
    return r.json()["token"]


def test_task_title_strips_trailing_deadline_and_priority():
    assert _clean_task_title("Fix the offline cache crash bug by tomorrow") == "Fix the offline cache crash bug"
    assert _clean_task_title("Schedule the final go/no-go checkpoint with leadership tomorrow") == "Schedule the final go/no-go checkpoint with leadership"
    assert _clean_task_title("Prepare the customer support escalation playbook by next Monday") == "Prepare the customer support escalation playbook"
    assert _clean_task_title("Benchmark PostgreSQL connection pooling performance by tomorrow as a high priority task") == "Benchmark PostgreSQL connection pooling performance"
    assert (
        _clean_task_title("Run the load test benchmark on the webhook queue by 2026-12-24 and share the latency report")
        == "Run the load test benchmark on the webhook queue and share the latency report"
    )


def test_polite_question_is_suggested_and_clean_benchmark_scores(client):
    sample = SAMPLE_TRANSCRIPTS[0]
    res = client.post(
        "/api/evaluation/run",
        json={
            "title": "Strict Q4 Benchmark",
            "meeting_date": sample["meeting_date"],
            "transcript": sample["transcript"],
            "ground_truth_decisions": sample["ground_truth"]["decisions"],
            "ground_truth_action_items": sample["ground_truth"]["action_items"],
            "similarity_threshold": 0.35,
        },
    )
    assert res.status_code == 201
    data = res.json()
    metrics = data["metrics"]
    assert metrics["decisions"]["precision"] == 1.0
    assert metrics["decisions"]["recall"] == 1.0
    assert metrics["action_items"]["precision"] == 1.0
    assert metrics["action_items"]["recall"] == 1.0
    assert metrics["owner_accuracy"]["accuracy"] == 1.0
    assert metrics["deadline_accuracy"]["accuracy"] == 1.0
    assert metrics["overall"]["f1_score"] == 1.0
    # Polite request kept separately under suggested_tasks (never lost, never auto-confirmed)
    assert len(data["predicted"]["suggested_tasks"]) == 1
    assert data["predicted"]["suggested_tasks"][0]["status"] == "Needs Review"


def test_whisper_pipeline_passes_transcription_into_analysis(client):
    fake_whisper_obj = MagicMock()
    fake_whisper_obj.model_dump.return_value = {
        "segments": [
            {"start": 12.0, "text": "We decided to adopt PostgreSQL on Supabase for production."},
            {"start": 28.0, "text": "I will finalize the launch checklist by 2026-12-25."},
        ]
    }

    orig_key = settings.openai_api_key
    orig_provider = settings.ai_provider
    orig_wmode = settings.whisper_mode
    settings.openai_api_key = "sk-test-dummy-not-real"
    settings.ai_provider = "nlp_local"  # exercise real Whisper -> local NLP pipeline
    settings.whisper_mode = "openai_api"
    import io
    import wave

    wav_buf = io.BytesIO()
    with wave.open(wav_buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(16000)
        wf.writeframes(b"\x00\x00" * 16000)  # 1s valid silent WAV
    valid_wav_bytes = wav_buf.getvalue()

    try:
        with patch("openai.OpenAI") as mock_openai_cls:
            mock_openai_cls.return_value.audio.transcriptions.create.return_value = fake_whisper_obj
            r = client.post(
                "/api/meetings/analyze-audio",
                data={"title": "Audio Pipeline Test", "meeting_date": "2026-12-22", "provider": "nlp_local"},
                files={"file": ("sync.wav", valid_wav_bytes, "audio/wav")},
            )
        assert r.status_code == 201
        mtg = r.json()
        assert mtg["source_type"] == "audio_file"
        assert mtg["transcript"]["transcription_engine"] == "openai_whisper_api"
        assert mtg["transcript"]["has_timestamps"] is True
        assert any("PostgreSQL" in d["description"] for d in mtg["decisions"])
        assert any(a["deadline"] == "2026-12-25" for a in mtg["action_items"])
    finally:
        settings.openai_api_key = orig_key
        settings.ai_provider = orig_provider
        settings.whisper_mode = orig_wmode


def test_openai_llm_success_and_graceful_credit_fallback():
    import json
    from openai import RateLimitError
    import httpx as _httpx

    orig_key = settings.openai_api_key
    settings.openai_api_key = "sk-secret-value-must-never-leak"
    try:
        # 1. Successful structured OpenAI LLM extraction -> validated
        fake_msg = MagicMock()
        fake_msg.content = json.dumps({
            "short_summary": "Team finalized Q4 launch scope.",
            "detailed_summary": "Explicit decision made to freeze features and verify webhook latency.",
            "topics": ["Launch Readiness", "Webhooks"],
            "highlights": ["Freeze new features"],
            "decisions": [{
                "description": "Freeze new feature development effective immediately.",
                "classification": "explicit",
                "confidence": 0.92,
                "transcript_reference": "We decided to freeze new feature development effective immediately and focus strictly on stability and launch blockers.",
            }],
            "action_items": [{
                "description": "Update the pricing FAQ page",
                "owner": "Owner not specified",
                "deadline": "Deadline not specified",
                "priority": "Medium",
                "is_ai_suggested": False,
                "confidence": 0.85,
                "transcript_reference": "Someone needs to update the pricing FAQ page with the enterprise tier details before launch.",
            }],
            "unresolved_points": [],
        })
        fake_completion = MagicMock()
        fake_completion.choices = [MagicMock(message=fake_msg)]

        with patch("openai.OpenAI") as mock_openai_cls:
            mock_openai_cls.return_value.chat.completions.create.return_value = fake_completion
            out = analyze_transcript(
                SAMPLE_TRANSCRIPTS[0]["transcript"],
                "OpenAI SDK Test",
                "2026-12-22",
                provider="openai",
            )
        assert out["analysis_engine"] == "openai"
        assert "OpenAI LLM" in out["analysis_mode_label"]
        assert out["analysis"]["short_summary"] == "Team finalized Q4 launch scope."
        assert out["analysis"]["action_items"][0]["owner"] == "Owner not specified"
        assert out["analysis"]["action_items"][0]["deadline"] == "Deadline not specified"

        # 2. Insufficient quota / credits -> graceful fallback with NO key leaked
        fake_req = _httpx.Request("POST", "https://api.openai.com/v1/chat/completions")
        fake_res = _httpx.Response(429, request=fake_req)
        err = RateLimitError(
            "You exceeded your current quota (insufficient_quota).",
            response=fake_res,
            body={"error": {"code": "insufficient_quota"}},
        )
        with patch("openai.OpenAI") as mock_openai_cls:
            mock_openai_cls.return_value.chat.completions.create.side_effect = err
            fb = analyze_transcript(
                SAMPLE_TRANSCRIPTS[0]["transcript"],
                "Quota Fallback Test",
                "2026-12-22",
                provider="openai",
            )
        assert fb["analysis_engine"] == "nlp_local"
        joined_warnings = " ".join(fb["analysis"]["warnings"])
        assert "quota/credits exhausted" in joined_warnings.lower()
        assert "sk-secret-value-must-never-leak" not in joined_warnings
    finally:
        settings.openai_api_key = orig_key


def test_explicit_missing_provider_warns_and_falls_back_gracefully():
    orig_key = settings.openai_api_key
    settings.openai_api_key = ""
    try:
        out = analyze_transcript(
            SAMPLE_TRANSCRIPTS[0]["transcript"],
            "Fallback Test",
            "2026-12-22",
            provider="openai",
        )
        assert out["analysis_engine"] == "nlp_local"
        assert any("OPENAI_API_KEY" in w for w in out["analysis"]["warnings"])
    finally:
        settings.openai_api_key = orig_key


def test_require_auth_and_cross_user_isolation(client):
    settings.require_auth = True
    # Unauthenticated calls must fail with 401
    assert client.get("/api/dashboard").status_code == 401
    assert client.get("/api/meetings").status_code == 401
    assert client.get("/api/action-items").status_code == 401
    assert client.get("/api/evaluation").status_code == 401

    tok_a = _signup_and_token(client, "Alice", "alice@minutex.ai")
    tok_b = _signup_and_token(client, "Bob", "bob@minutex.ai")
    hdr_a = {"Authorization": f"Bearer {tok_a}"}
    hdr_b = {"Authorization": f"Bearer {tok_b}"}

    # Alice creates a meeting + evaluation
    ma = client.post(
        "/api/meetings/analyze-text",
        headers=hdr_a,
        json={
            "title": "Alice Confidential Strategy",
            "meeting_date": "2026-12-22",
            "transcript": SAMPLE_TRANSCRIPTS[0]["transcript"],
        },
    )
    assert ma.status_code == 201
    mid_a = ma.json()["id"]
    dec_a = ma.json()["decisions"][0]["id"]
    act_a = ma.json()["action_items"][0]["id"]
    unr_a = ma.json()["unresolved_points"][0]["id"]

    ea = client.post(
        "/api/evaluation/run",
        headers=hdr_a,
        json={
            "title": "Alice Private Eval",
            "transcript": SAMPLE_TRANSCRIPTS[0]["transcript"],
            "ground_truth_decisions": SAMPLE_TRANSCRIPTS[0]["ground_truth"]["decisions"],
            "ground_truth_action_items": SAMPLE_TRANSCRIPTS[0]["ground_truth"]["action_items"],
        },
    )
    assert ea.status_code == 201
    eid_a = ea.json()["id"]

    # Bob sees ZERO of Alice's data across EVERY endpoint
    assert client.get("/api/meetings", headers=hdr_b).json() == []
    assert client.get("/api/dashboard", headers=hdr_b).json()["metrics"]["total_meetings"] == 0
    assert client.get("/api/action-items", headers=hdr_b).json()["items"] == []
    assert client.get("/api/evaluation", headers=hdr_b).json() == []
    assert client.get(f"/api/meetings/{mid_a}", headers=hdr_b).status_code == 404
    assert client.delete(f"/api/meetings/{mid_a}", headers=hdr_b).status_code == 404
    assert client.post(f"/api/meetings/{mid_a}/regenerate", headers=hdr_b, json={}).status_code == 404
    assert client.get(f"/api/meetings/{mid_a}/export/pdf", headers=hdr_b).status_code == 404
    assert client.get(f"/api/meetings/{mid_a}/export/csv", headers=hdr_b).status_code == 404
    assert client.patch(f"/api/decisions/{dec_a}", headers=hdr_b, json={"status": "Rejected"}).status_code == 404
    assert client.patch(f"/api/action-items/{act_a}", headers=hdr_b, json={"status": "Completed"}).status_code == 404
    assert client.delete(f"/api/action-items/{act_a}", headers=hdr_b).status_code == 404
    assert client.patch(f"/api/unresolved/{unr_a}", headers=hdr_b, json={"status": "Resolved"}).status_code == 404
    assert client.delete(f"/api/evaluation/{eid_a}", headers=hdr_b).status_code == 404

    # Alice still has full access including authenticated PDF/CSV export
    assert client.get(f"/api/meetings/{mid_a}", headers=hdr_a).status_code == 200
    assert client.get(f"/api/meetings/{mid_a}/export/pdf", headers=hdr_a).status_code == 200
    assert client.get(f"/api/meetings/{mid_a}/export/csv", headers=hdr_a).status_code == 200

    # Invalid bearer token rejected even in dev mode
    settings.require_auth = False
    assert client.get("/api/meetings", headers={"Authorization": "Bearer forged.token"}).status_code == 401


def test_security_headers_cors_health_and_rate_limiting(client):
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json()["database_connected"] is True
    assert r.headers.get("X-Content-Type-Options") == "nosniff"
    assert r.headers.get("X-Frame-Options") == "DENY"
    assert "*" not in settings.cors_origins
    assert check_db_health() is True

    # Disallowed CORS origin must NOT be echoed back
    preflight = client.options(
        "/api/meetings",
        headers={
            "Origin": "https://evil.example.com",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert preflight.headers.get("access-control-allow-origin") != "https://evil.example.com"
    assert preflight.headers.get("access-control-allow-origin") != "*"

    # Rate limit triggers 429 on repeated auth hits
    last_status = None
    for _ in range(32):
        last_status = client.post("/api/auth/login", json={"email": "x@y.com", "password": "wrong"}).status_code
    assert last_status == 429


def test_production_secret_key_and_postgres_url_normalization(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("SECRET_KEY", "meetmind-dev-secret-change-in-production-2026")
    with pytest.raises(RuntimeError):
        Settings()

    norm = _normalize_database_url("postgres://user:pass@host:5432/db")
    assert norm.startswith("postgresql")


def test_audio_housekeeping_questions_and_topic_noise_filtered():
    noisy_tx = """[00:00:05] Speaker 1: Morning guys, switch on your camera and raise your hand.
[00:00:12] Speaker 1: Can you switch on your camera please? Switch on your camera!
[00:00:20] Speaker 1: So how we are going to start?
[00:00:30] Speaker 1: Today is group discussion on corporate communication and corporate communication ethics.
[00:00:45] Speaker 1: Abhishek what is corporate communication according to you?
[00:01:00] Speaker 1: Kushijan, can you switch on your camera?
[00:01:15] Speaker 1: Can you build upon Abhishek's argument about corporate communication?"""
    res = analyze_transcript(noisy_tx, "Audio Noise Test", "2026-12-22", provider="nlp_local")
    topics_low = " | ".join(res["analysis"]["topics"]).lower()
    assert "switch your" not in topics_low
    assert "your camera" not in topics_low
    assert "raise your" not in topics_low
    assert "corporate communication" in topics_low
    assert "single-speaker" in res["analysis"]["short_summary"].lower()

    unr = [u["description"].lower() for u in res["analysis"]["unresolved_points"]]
    assert not any("switch on your camera" in u for u in unr)
    assert not any("how we are going to start" in u for u in unr)
    assert any("abhishek what is corporate communication" in u for u in unr)
    assert any("build upon abhishek" in u for u in unr)
