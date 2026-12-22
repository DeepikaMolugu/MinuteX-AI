from __future__ import annotations

import io
import os
import subprocess
import sys
from pathlib import Path

os.environ["DATABASE_URL"] = "sqlite:////tmp/test_ps7_compliance.db"
BACKEND_ROOT = Path(__file__).resolve().parent.parent
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

import pytest
from docx import Document
from fastapi.testclient import TestClient
from reportlab.pdfgen import canvas

from app.database import Base, engine
from app.main import app
from app.services.analysis_engine import analyze_transcript
from app.services.evaluation_service import evaluate_extraction
from app.services.sample_data import SAMPLE_TRANSCRIPTS
from app.services.transcription_service import _decode_audio_with_ffmpeg
from app.services.validator import (
    DEADLINE_MISSING,
    INTERPRETATION_LABEL,
    OWNER_MISSING,
    REFERENCE_MISSING,
    validate_and_ground_analysis,
)


@pytest.fixture(autouse=True)
def reset_db():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield


@pytest.fixture
def client():
    with TestClient(app) as c:
        yield c


# --- REQUIREMENT 1: Multiple Input Formats & Speaker Labels ---
def test_req1_all_transcript_formats_txt_md_srt_vtt_pdf_docx(client):
    sample_txt = "[00:00:10] Alice: We decided to adopt PostgreSQL.\n[00:00:25] Bob: I will prepare the migration plan by 2026-12-26."
    srt_txt = "1\n00:00:10,000 --> 00:00:15,000\nAlice: We decided to adopt PostgreSQL.\n\n2\n00:00:20,000 --> 00:00:25,000\nBob: I will prepare the migration plan by 2026-12-26."
    vtt_txt = "WEBVTT\n\n00:00:10.000 --> 00:00:15.000\nAlice: We decided to adopt PostgreSQL.\n\n00:00:20.000 --> 00:00:25.000\nBob: I will prepare the migration plan by 2026-12-26."

    # PDF bytes
    pdf_buf = io.BytesIO()
    c = canvas.Canvas(pdf_buf)
    c.drawString(72, 720, "[00:00:10] Alice: We decided to adopt PostgreSQL.")
    c.drawString(72, 700, "[00:00:25] Bob: I will prepare the migration plan by 2026-12-26.")
    c.save()
    pdf_bytes = pdf_buf.getvalue()

    # DOCX bytes
    doc = Document()
    doc.add_paragraph("[00:00:10] Alice: We decided to adopt PostgreSQL.")
    doc.add_paragraph("[00:00:25] Bob: I will prepare the migration plan by 2026-12-26.")
    docx_buf = io.BytesIO()
    doc.save(docx_buf)
    docx_bytes = docx_buf.getvalue()

    cases = [
        ("meeting.txt", sample_txt.encode("utf-8"), "text/plain"),
        ("meeting.md", sample_txt.encode("utf-8"), "text/markdown"),
        ("meeting.srt", srt_txt.encode("utf-8"), "text/plain"),
        ("meeting.vtt", vtt_txt.encode("utf-8"), "text/vtt"),
        ("meeting.pdf", pdf_bytes, "application/pdf"),
        ("meeting.docx", docx_bytes, "application/vnd.openxmlformats-officedocument.wordprocessingml.document"),
    ]
    for fname, content, mime in cases:
        r = client.post(
            "/api/meetings/analyze-file",
            data={"title": f"Format Test {fname}", "meeting_date": "2026-12-22"},
            files={"file": (fname, content, mime)},
        )
        assert r.status_code == 201, f"Failed for {fname}: {r.text}"
        data = r.json()
        assert data["participants"] == ["Alice", "Bob"], f"Speakers wrong for {fname}: {data['participants']}"
        assert data["transcript"]["has_timestamps"] is True
        assert len(data["decisions"]) >= 1
        assert len(data["action_items"]) >= 1


def test_req1_audio_and_mp4_video_ffmpeg_decoding(tmp_path):
    ffmpeg = "/opt/homebrew/bin/ffmpeg"
    if not Path(ffmpeg).exists():
        pytest.skip("ffmpeg not available")
    formats = [
        ("tone.mp3", [ffmpeg, "-y", "-f", "lavfi", "-i", "sine=frequency=440:duration=1", "-loglevel", "error"]),
        ("tone.wav", [ffmpeg, "-y", "-f", "lavfi", "-i", "sine=frequency=440:duration=1", "-loglevel", "error"]),
        ("tone.m4a", [ffmpeg, "-y", "-f", "lavfi", "-i", "sine=frequency=440:duration=1", "-c:a", "aac", "-loglevel", "error"]),
        ("clip.mp4", [ffmpeg, "-y", "-f", "lavfi", "-i", "color=c=black:s=160x120:d=1", "-f", "lavfi", "-i", "sine=frequency=440:duration=1", "-c:v", "libx264", "-c:a", "aac", "-shortest", "-loglevel", "error"]),
    ]
    for name, base_cmd in formats:
        out_path = tmp_path / name
        subprocess.run(base_cmd + [str(out_path)], check=True)
        pcm = _decode_audio_with_ffmpeg(out_path)
        assert len(pcm) > 8000, f"Expected 16kHz PCM audio from {name}"


def test_req1_single_speaker_placeholder_never_assigned_as_owner():
    tx = "[00:00:10] Speaker 1: I will send the revised proposal by Friday."
    res = analyze_transcript(tx, "Undiarized Audio", "2026-12-22", provider="nlp_local")
    assert len(res["analysis"]["action_items"]) == 1
    assert res["analysis"]["action_items"][0]["owner"] == OWNER_MISSING


# --- REQUIREMENT 3: Explicit Decisions vs AI Interpretations ---
def test_req3_explicit_vs_interpretation_react_example():
    tx = (
        "[00:00:10] Maya: We have decided to use React.\n"
        "[00:00:25] Omar: We could consider using React for the admin portal."
    )
    res = analyze_transcript(tx, "Frontend Choice", "2026-12-22", provider="nlp_local")
    decs = res["analysis"]["decisions"]
    explicit = [d for d in decs if d["classification"] == "explicit"]
    interps = [d for d in decs if d["classification"] == "interpretation"]
    assert len(explicit) == 1
    assert "decided to use react" in explicit[0]["description"].lower()
    assert len(interps) == 1
    assert "could consider using react" in interps[0]["description"].lower()
    assert interps[0]["interpretation_label"] == INTERPRETATION_LABEL
    assert interps[0]["status"] == "Needs Review"
    assert interps[0]["segment_id"] == "seg-002"


# --- REQUIREMENT 4: Missing / Invalid Owners & Deadlines + Speaker Separation ---
def test_req4_missing_and_invalid_owner_deadline_and_speaker_separation():
    segments = [
        {"segment_id": "seg-001", "index": 1, "speaker": "Alice", "timestamp": "00:01:00", "text": "We should send the quarterly report by Friday."},
        {"segment_id": "seg-002", "index": 2, "speaker": "Bob", "timestamp": "00:02:00", "text": "Someone needs to update the docs."},
        {"segment_id": "seg-003", "index": 3, "speaker": "Alice", "timestamp": "00:03:00", "text": "Alice will prepare the slides."},
        {"segment_id": "seg-004", "index": 4, "speaker": "Bob", "timestamp": "00:04:00", "text": "Someone needs to fix the login bug by 2026-12-29."},
    ]
    # Test validator guards against invalid owner, invalid date, ungrounded ref
    raw = {
        "short_summary": "s",
        "detailed_summary": "d",
        "decisions": [
            {"description": "Ghost decision", "classification": "explicit", "transcript_reference": "completely nonexistent quote xyz"}
        ],
        "action_items": [
            {"description": "Send quarterly report", "owner": "Owner not specified", "deadline": "Friday", "transcript_reference": "We should send the quarterly report by Friday."},
            {"description": "Update docs", "owner": "Imaginary CEO", "deadline": "2026-02-30", "transcript_reference": "Someone needs to update the docs."},
            {"description": "Prepare slides", "owner": "Alice", "deadline": "2026-12-31", "transcript_reference": "Alice will prepare the slides."},
            {"description": "Fix login bug", "owner": "Owner not specified", "deadline": "2026-12-29", "transcript_reference": "Someone needs to fix the login bug by 2026-12-29."},
        ],
    }
    v = validate_and_ground_analysis(raw, segments, ["Alice", "Bob"], "2026-12-22")
    assert v["decisions"][0]["reference_status"] == REFERENCE_MISSING
    assert v["decisions"][0]["segment_id"] is None

    # 1. Missing owner with valid deadline -> Friday (2026-12-25)
    assert v["action_items"][0]["owner"] == OWNER_MISSING
    assert v["action_items"][0]["deadline"] == "2026-12-25"
    # 2. Invalid owner + invalid date (Feb 30) -> both reset
    assert v["action_items"][1]["owner"] == OWNER_MISSING
    assert v["action_items"][1]["deadline"] == DEADLINE_MISSING
    # 3. Missing deadline with valid owner (LLM tried to invent 2026-12-31) -> reset
    assert v["action_items"][2]["owner"] == "Alice"
    assert v["action_items"][2]["deadline"] == DEADLINE_MISSING
    # 4. Missing owner with valid ISO date
    assert v["action_items"][3]["owner"] == OWNER_MISSING
    assert v["action_items"][3]["deadline"] == "2026-12-29"

    # Also verify speaker is NOT confused with owner on "We should send..."
    live = analyze_transcript(
        "[00:01:00] Alice: We should send the quarterly report by Friday.",
        "Speaker Separation",
        "2026-12-22",
        provider="nlp_local",
    )
    assert live["analysis"]["action_items"][0]["owner"] == OWNER_MISSING


# --- REQUIREMENT 6: Human-in-the-Loop Persistence & Regeneration ---
def test_req6_human_review_persists_and_regenerate_respects_rejections(client):
    sample = SAMPLE_TRANSCRIPTS[0]
    mtg = client.post(
        "/api/meetings/analyze-text",
        json={"title": sample["title"], "meeting_date": sample["meeting_date"], "transcript": sample["transcript"]},
    ).json()
    mid = mtg["id"]
    interp = next(d for d in mtg["decisions"] if d["classification"] == "interpretation")
    explicit = next(d for d in mtg["decisions"] if d["classification"] == "explicit")
    task = mtg["action_items"][0]

    # Confirm explicit, reject first task, edit second, add manual decision & task
    assert client.patch(f"/api/decisions/{explicit['id']}", json={"status": "Confirmed"}).status_code == 200
    assert client.patch(f"/api/action-items/{task['id']}", json={"status": "Rejected"}).status_code == 200
    assert client.post(f"/api/meetings/{mid}/decisions", json={"description": "Manual verified decision", "status": "Confirmed"}).status_code == 201
    assert client.post("/api/action-items", json={"meeting_id": mid, "description": "Manual follow-up task", "owner": "Priya Nair", "deadline": "2026-12-30"}).status_code == 201

    # Regenerate report -> must preserve rejection & keep unapproved interpretation Needs Review
    regen = client.post(f"/api/meetings/{mid}/regenerate", json={"refresh_summary": True}).json()
    assert regen["status"] == "Reviewed"
    reloaded = client.get(f"/api/meetings/{mid}").json()
    re_interp = next(d for d in reloaded["decisions"] if d["id"] == interp["id"])
    re_task = next(a for a in reloaded["action_items"] if a["id"] == task["id"])
    assert re_interp["status"] == "Needs Review"  # NEVER auto-confirmed
    assert re_task["status"] == "Rejected"  # Rejected stays rejected!
    assert any(d["description"] == "Manual verified decision" for d in reloaded["decisions"])
    assert any(a["description"] == "Manual follow-up task" for a in reloaded["action_items"])


# --- REQUIREMENT 7: Bipartite Match (No Double Counting) & Multi-Benchmark Check ---
def test_req7_no_double_counting_and_all_sample_benchmarks(client):
    # 1 prediction must NEVER satisfy 2 ground-truth items
    ev = evaluate_extraction(
        gt_decisions=["Freeze feature development until launch", "Freeze new feature development before release"],
        pred_decisions=[{"description": "Freeze feature development until launch"}],
        gt_actions=[],
        pred_actions=[],
        threshold=0.35,
    )
    assert ev["decisions"]["true_positives"] == 1
    assert ev["decisions"]["false_negatives"] == 1
    assert ev["decisions"]["false_positives"] == 0
    assert ev["decisions"]["precision"] == 1.0
    assert ev["decisions"]["recall"] == 0.5

    # Run all 3 independent pre-annotated benchmarks through the real API pipeline
    for s in SAMPLE_TRANSCRIPTS:
        r = client.post(
            "/api/evaluation/run",
            json={
                "title": s["title"],
                "meeting_date": s["meeting_date"],
                "transcript": s["transcript"],
                "ground_truth_decisions": s["ground_truth"]["decisions"],
                "ground_truth_action_items": s["ground_truth"]["action_items"],
                "similarity_threshold": 0.35,
            },
        )
        assert r.status_code == 201
        m = r.json()["metrics"]
        assert m["overall"]["f1_score"] is not None and m["overall"]["f1_score"] >= 0.85, (
            f"Low F1 on {s['title']}: {m}"
        )
        assert m["owner_accuracy"]["accuracy"] == 1.0, f"Owner acc < 1 on {s['title']}: {m}"
