from __future__ import annotations

import os
import sys
from pathlib import Path

os.environ["DATABASE_URL"] = "sqlite:////tmp/test_meetmind_pytest.db"
BACKEND_ROOT = Path(__file__).resolve().parent.parent
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

import pytest
from fastapi.testclient import TestClient

from app.database import Base, engine
from app.main import app
from app.services.evaluation_service import evaluate_extraction
from app.services.sample_data import SAMPLE_TRANSCRIPTS
from app.services.transcript_parser import parse_transcript
from app.services.validator import (
    DEADLINE_MISSING,
    INTERPRETATION_LABEL,
    OWNER_MISSING,
    validate_and_ground_analysis,
)


@pytest.fixture(autouse=True)
def clean_db():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield


@pytest.fixture
def client():
    with TestClient(app) as c:
        yield c


def test_transcript_parser_preserves_speakers_and_timestamps():
    sample = SAMPLE_TRANSCRIPTS[0]["transcript"]
    parsed = parse_transcript(sample)
    assert parsed["speaker_count"] == 4
    assert parsed["has_timestamps"] is True
    assert parsed["segments"][0]["speaker"] == "Priya Nair"
    assert parsed["segments"][0]["timestamp"] == "00:00:15"


def test_validator_prevents_fabricated_owner_deadline_and_auto_confirm():
    segments = [
        {
            "segment_id": "seg-001",
            "index": 1,
            "speaker": "Alice",
            "timestamp": "00:01:00",
            "text": "Sounds like we might postpone the migration until later.",
        },
        {
            "segment_id": "seg-002",
            "index": 2,
            "speaker": "Bob",
            "timestamp": "00:02:00",
            "text": "Someone needs to update the security documentation.",
        },
    ]
    raw = {
        "short_summary": "test",
        "detailed_summary": "test",
        "decisions": [
            {
                "description": "Postpone the migration",
                "classification": "interpretation",
                "status": "Confirmed",  # Should be overridden to Needs Review!
                "confidence": 0.99,
                "transcript_reference": "Sounds like we might postpone the migration until later.",
            }
        ],
        "action_items": [
            {
                "description": "Update the security documentation",
                "owner": "Imaginary Person",  # Not in transcript -> must be reset!
                "deadline": "2026-12-30",  # Not in context -> must be reset!
                "priority": "High",
                "confidence": 0.9,
                "transcript_reference": "Someone needs to update the security documentation.",
            }
        ],
        "unresolved_points": [],
    }
    validated = validate_and_ground_analysis(raw, segments, ["Alice", "Bob"], "2026-12-22")
    dec = validated["decisions"][0]
    assert dec["status"] == "Needs Review"
    assert dec["interpretation_label"] == INTERPRETATION_LABEL
    task = validated["action_items"][0]
    assert task["owner"] == OWNER_MISSING
    assert task["deadline"] == DEADLINE_MISSING
    assert task["status"] == "Needs Review"
    assert len(validated["warnings"]) >= 2


def test_full_meeting_analysis_review_regenerate_and_export(client):
    sample = SAMPLE_TRANSCRIPTS[0]
    r = client.post(
        "/api/meetings/analyze-text",
        json={
            "title": sample["title"],
            "meeting_date": sample["meeting_date"],
            "transcript": sample["transcript"],
        },
    )
    assert r.status_code == 201
    mtg = r.json()
    mid = mtg["id"]
    assert mtg["analysis_engine"] == "nlp_local"
    assert len(mtg["decisions"]) >= 2
    assert len(mtg["action_items"]) >= 4
    assert len(mtg["unresolved_points"]) >= 1

    # Verify explicit vs interpretation distinction
    assert any(d["classification"] == "explicit" for d in mtg["decisions"])
    assert any(
        d["classification"] == "interpretation"
        and d["interpretation_label"] == INTERPRETATION_LABEL
        and d["status"] == "Needs Review"
        for d in mtg["decisions"]
    )

    # Confirm one explicit decision
    dec_id = mtg["decisions"][0]["id"]
    rd = client.patch(f"/api/decisions/{dec_id}", json={"status": "Confirmed"})
    assert rd.status_code == 200
    assert rd.json()["status"] == "Confirmed"

    # Verify missing owner/deadline not invented
    faq_tasks = [a for a in mtg["action_items"] if "pricing" in a["description"].lower()]
    assert faq_tasks
    assert faq_tasks[0]["owner"] == OWNER_MISSING

    # Edit action item & mark completed
    tid = faq_tasks[0]["id"]
    rt = client.patch(
        f"/api/action-items/{tid}",
        json={"owner": "Priya Nair", "deadline": "2026-12-27", "status": "Completed"},
    )
    assert rt.status_code == 200
    assert rt.json()["status"] == "Completed"
    assert rt.json()["owner"] == "Priya Nair"

    # Regenerate report from human-reviewed records
    rr = client.post(f"/api/meetings/{mid}/regenerate", json={"refresh_summary": True})
    assert rr.status_code == 200
    assert rr.json()["status"] == "Reviewed"

    # PDF & CSV exports
    pdf_r = client.get(f"/api/meetings/{mid}/export/pdf")
    assert pdf_r.status_code == 200
    assert pdf_r.content.startswith(b"%PDF")

    csv_r = client.get(f"/api/meetings/{mid}/export/csv")
    assert csv_r.status_code == 200
    assert "Task Description" in csv_r.text

    # Dashboard metrics reflect DB
    dash = client.get("/api/dashboard").json()
    assert dash["metrics"]["total_meetings"] == 1
    assert dash["metrics"]["completed_tasks"] >= 1


def test_file_upload_txt_and_validation(client):
    sample_text = SAMPLE_TRANSCRIPTS[1]["transcript"].encode("utf-8")
    r = client.post(
        "/api/meetings/analyze-file",
        data={"title": "Sprint 24 TXT", "meeting_date": "2026-12-22"},
        files={"file": ("sprint24.txt", sample_text, "text/plain")},
    )
    assert r.status_code == 201
    assert r.json()["source_type"] == "transcript_file"

    bad = client.post(
        "/api/meetings/analyze-file",
        data={"title": "Bad", "meeting_date": "2026-12-22"},
        files={"file": ("malware.exe", b"nope", "application/octet-stream")},
    )
    assert bad.status_code == 400


def test_audio_upload_returns_honest_unavailable_error_without_whisper(client):
    r = client.post(
        "/api/meetings/analyze-audio",
        data={"title": "Audio Test", "meeting_date": "2026-12-22"},
        files={"file": ("call.mp3", b"ID3fakebytes", "audio/mpeg")},
    )
    # Without OPENAI_API_KEY or local whisper, MUST honestly return 503 instead of fake data
    assert r.status_code == 503
    assert r.json()["detail"]["code"] == "WHISPER_UNAVAILABLE"


def test_auth_signup_and_login(client):
    su = client.post(
        "/api/auth/signup",
        json={
            "full_name": "Priya Nair",
            "email": "priya@meetmind.ai",
            "password": "StrongPassword123",
            "role": "Product Lead",
        },
    )
    assert su.status_code == 201
    token = su.json()["token"]

    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["email"] == "priya@meetmind.ai"

    li = client.post(
        "/api/auth/login",
        json={"email": "priya@meetmind.ai", "password": "StrongPassword123"},
    )
    assert li.status_code == 200


def test_evaluation_endpoint_and_zero_denominator_safety():
    empty_eval = evaluate_extraction([], [], [], [])
    assert empty_eval["decisions"]["precision"] is None
    assert empty_eval["decisions"]["recall"] is None
    assert empty_eval["overall"]["f1_score"] is None
    assert empty_eval["owner_accuracy"]["accuracy"] is None


def test_evaluation_api_run(client):
    sample = SAMPLE_TRANSCRIPTS[0]
    r = client.post(
        "/api/evaluation/run",
        json={
            "title": "Q4 Benchmark",
            "meeting_date": sample["meeting_date"],
            "transcript": sample["transcript"],
            "ground_truth_decisions": sample["ground_truth"]["decisions"],
            "ground_truth_action_items": sample["ground_truth"]["action_items"],
            "similarity_threshold": 0.35,
        },
    )
    assert r.status_code == 201
    metrics = r.json()["metrics"]
    assert metrics["decisions"]["true_positives"] >= 2
    assert metrics["action_items"]["true_positives"] >= 4
    assert metrics["overall"]["f1_score"] > 0.7
