from __future__ import annotations

import json
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from fastapi.responses import Response
from sqlalchemy import desc, or_
from sqlalchemy.orm import Session

from app.config import UPLOAD_DIR, settings
from app.database import get_db
from app.models import (
    ActionItem,
    Decision,
    Meeting,
    Transcript,
    UnresolvedPoint,
    User,
)
from app.schemas import AnalyzeTextRequest, RegenerateRequest
from app.security import resolve_request_user
from app.services.analysis_engine import analyze_transcript
from app.services.pdf_service import generate_actions_csv, generate_meeting_pdf
from app.services.sample_data import SAMPLE_TRANSCRIPTS
from app.services.transcript_parser import extract_text_from_file
from app.services.transcription_service import (
    TranscriptionUnavailableError,
    transcribe_audio_file,
)
from app.services.validator import DEADLINE_MISSING, INTERPRETATION_LABEL, OWNER_MISSING

router = APIRouter(prefix="/api", tags=["Meetings"])

ALLOWED_TRANSCRIPT_EXTS = {".txt", ".pdf", ".docx", ".vtt", ".srt", ".md"}
ALLOWED_AUDIO_EXTS = {".mp3", ".wav", ".m4a", ".mp4"}


def _safe_json_loads(raw: Optional[str], fallback):
    if not raw:
        return fallback
    try:
        return json.loads(raw)
    except Exception:
        return fallback


def serialize_decision(d: Decision) -> dict:
    return {
        "id": d.id,
        "meeting_id": d.meeting_id,
        "description": d.description,
        "classification": d.classification,
        "interpretation_label": d.interpretation_label,
        "status": d.status,
        "confidence": d.confidence,
        "transcript_reference": d.transcript_reference,
        "reference_status": d.reference_status,
        "segment_id": d.segment_id,
        "speaker": d.speaker,
        "timestamp": d.timestamp,
        "notes": d.notes,
        "created_at": d.created_at.isoformat() if d.created_at else None,
    }


def serialize_action(a: ActionItem, meeting_title: str = "", meeting_date: str = "") -> dict:
    is_overdue = False
    if a.deadline_iso and a.status not in {"Completed", "Rejected"}:
        try:
            dl_dt = datetime.strptime(a.deadline_iso, "%Y-%m-%d").date()
            is_overdue = dl_dt < datetime.now(timezone.utc).date()
        except ValueError:
            pass
    return {
        "id": a.id,
        "meeting_id": a.meeting_id,
        "meeting_title": meeting_title or (a.meeting.title if a.meeting else ""),
        "meeting_date": meeting_date or (a.meeting.meeting_date if a.meeting else ""),
        "description": a.description,
        "owner": a.owner,
        "deadline": a.deadline,
        "deadline_iso": a.deadline_iso,
        "priority": a.priority,
        "status": a.status,
        "is_ai_suggested": a.is_ai_suggested,
        "is_overdue": is_overdue,
        "confidence": a.confidence,
        "transcript_reference": a.transcript_reference,
        "reference_status": a.reference_status,
        "segment_id": a.segment_id,
        "speaker": a.speaker,
        "timestamp": a.timestamp,
        "created_at": a.created_at.isoformat() if a.created_at else None,
        "updated_at": a.updated_at.isoformat() if a.updated_at else None,
    }


def serialize_unresolved(u: UnresolvedPoint) -> dict:
    return {
        "id": u.id,
        "meeting_id": u.meeting_id,
        "description": u.description,
        "point_type": u.point_type,
        "status": u.status,
        "transcript_reference": u.transcript_reference,
        "reference_status": u.reference_status,
        "segment_id": u.segment_id,
        "speaker": u.speaker,
        "timestamp": u.timestamp,
        "created_at": u.created_at.isoformat() if u.created_at else None,
    }


def serialize_meeting_summary(m: Meeting) -> dict:
    decisions = [d for d in m.decisions if d.status != "Rejected"]
    actions = [a for a in m.action_items if a.status != "Rejected"]
    return {
        "id": m.id,
        "title": m.title,
        "meeting_date": m.meeting_date,
        "source_type": m.source_type,
        "original_filename": m.original_filename,
        "analysis_engine": m.analysis_engine,
        "analysis_mode_label": m.analysis_mode_label,
        "short_summary": m.short_summary,
        "participants": _safe_json_loads(m.participants_json, []),
        "topics": _safe_json_loads(m.topics_json, []),
        "status": m.status,
        "is_demo": m.is_demo,
        "decisions_count": len(decisions),
        "confirmed_decisions_count": sum(1 for d in decisions if d.status == "Confirmed"),
        "interpretations_count": sum(1 for d in decisions if d.classification == "interpretation"),
        "action_items_count": len(actions),
        "pending_tasks_count": sum(1 for a in actions if a.status in {"Pending", "Confirmed", "Needs Review"}),
        "completed_tasks_count": sum(1 for a in actions if a.status == "Completed"),
        "unresolved_count": sum(1 for u in m.unresolved_points if u.status != "Rejected"),
        "created_at": m.created_at.isoformat() if m.created_at else None,
        "updated_at": m.updated_at.isoformat() if m.updated_at else None,
    }


def serialize_meeting_detail(m: Meeting) -> dict:
    base = serialize_meeting_summary(m)
    tx = m.transcript
    base.update(
        {
            "detailed_summary": m.detailed_summary,
            "highlights": _safe_json_loads(m.highlights_json, []),
            "warnings": _safe_json_loads(m.warnings_json, []),
            "transcript": {
                "raw_text": tx.raw_text if tx else "",
                "segments": _safe_json_loads(tx.segments_json, []) if tx else [],
                "word_count": tx.word_count if tx else 0,
                "speaker_count": tx.speaker_count if tx else 0,
                "has_timestamps": tx.has_timestamps if tx else False,
                "transcription_engine": tx.transcription_engine if tx else None,
            },
            "decisions": [serialize_decision(d) for d in m.decisions],
            "action_items": [serialize_action(a, m.title, m.meeting_date) for a in m.action_items],
            "unresolved_points": [serialize_unresolved(u) for u in m.unresolved_points],
        }
    )
    return base


def _persist_analysis_result(
    db: Session,
    title: str,
    meeting_date: str,
    source_type: str,
    result: dict,
    user: Optional[User] = None,
    original_filename: Optional[str] = None,
    transcription_engine: Optional[str] = None,
    is_demo: bool = False,
) -> Meeting:
    parsed = result["parsed"]
    analysis = result["analysis"]

    meeting = Meeting(
        user_id=user.id if user else None,
        title=title.strip(),
        meeting_date=meeting_date.strip(),
        source_type=source_type,
        original_filename=original_filename,
        analysis_engine=result["analysis_engine"],
        analysis_mode_label=result["analysis_mode_label"],
        short_summary=analysis["short_summary"],
        detailed_summary=analysis["detailed_summary"],
        topics_json=json.dumps(analysis["topics"]),
        highlights_json=json.dumps(analysis["highlights"]),
        participants_json=json.dumps(analysis["participants"]),
        status="Analyzed",
        is_demo=is_demo,
        warnings_json=json.dumps(analysis["warnings"]),
    )
    db.add(meeting)
    db.flush()

    tx = Transcript(
        meeting_id=meeting.id,
        raw_text=parsed["raw_text"],
        segments_json=json.dumps(parsed["segments"]),
        word_count=parsed["word_count"],
        speaker_count=parsed["speaker_count"],
        has_timestamps=parsed["has_timestamps"],
        transcription_engine=transcription_engine,
    )
    db.add(tx)

    for d in analysis["decisions"]:
        db.add(
            Decision(
                meeting_id=meeting.id,
                description=d["description"],
                classification=d["classification"],
                interpretation_label=d.get("interpretation_label"),
                status=d["status"],
                confidence=d["confidence"],
                transcript_reference=d["transcript_reference"],
                reference_status=d["reference_status"],
                segment_id=d.get("segment_id"),
                speaker=d.get("speaker"),
                timestamp=d.get("timestamp"),
                notes=d.get("notes"),
            )
        )

    for a in analysis["action_items"]:
        db.add(
            ActionItem(
                meeting_id=meeting.id,
                description=a["description"],
                owner=a["owner"],
                deadline=a["deadline"],
                deadline_iso=a.get("deadline_iso"),
                priority=a["priority"],
                status=a["status"],
                is_ai_suggested=a["is_ai_suggested"],
                confidence=a["confidence"],
                transcript_reference=a["transcript_reference"],
                reference_status=a["reference_status"],
                segment_id=a.get("segment_id"),
                speaker=a.get("speaker"),
                timestamp=a.get("timestamp"),
            )
        )

    for u in analysis["unresolved_points"]:
        db.add(
            UnresolvedPoint(
                meeting_id=meeting.id,
                description=u["description"],
                point_type=u["point_type"],
                status=u["status"],
                transcript_reference=u["transcript_reference"],
                reference_status=u["reference_status"],
                segment_id=u.get("segment_id"),
                speaker=u.get("speaker"),
                timestamp=u.get("timestamp"),
            )
        )

    db.commit()
    db.refresh(meeting)
    return meeting


def _owner_filter(query, model, user: Optional[User]):
    """Strictly isolate records by authenticated user_id (or unowned guest rows in dev demo mode)."""
    if user is not None:
        return query.filter(model.user_id == user.id)
    return query.filter(model.user_id.is_(None))


def get_owned_meeting(db: Session, meeting_id: int, user: Optional[User]) -> Meeting:
    q = db.query(Meeting).filter(Meeting.id == meeting_id)
    meeting = _owner_filter(q, Meeting, user).first()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting report not found.")
    return meeting


def _sanitize_filename(name: Optional[str], fallback: str) -> str:
    base = Path(name or fallback).name.strip()
    return base or fallback


@router.get("/dashboard")
def get_dashboard(
    db: Session = Depends(get_db),
    user: Optional[User] = Depends(resolve_request_user),
):
    meetings = _owner_filter(db.query(Meeting), Meeting, user).order_by(desc(Meeting.created_at)).all()
    meeting_ids = [m.id for m in meetings]
    if meeting_ids:
        all_decisions = (
            db.query(Decision)
            .filter(Decision.meeting_id.in_(meeting_ids), Decision.status != "Rejected")
            .all()
        )
        all_actions = (
            db.query(ActionItem)
            .filter(ActionItem.meeting_id.in_(meeting_ids), ActionItem.status != "Rejected")
            .all()
        )
    else:
        all_decisions = []
        all_actions = []

    pending_tasks = sum(1 for a in all_actions if a.status in {"Pending", "Confirmed", "Needs Review"})
    completed_tasks = sum(1 for a in all_actions if a.status == "Completed")
    needs_review_count = (
        sum(1 for d in all_decisions if d.status == "Needs Review")
        + sum(1 for a in all_actions if a.status == "Needs Review")
    )
    overdue_count = 0
    today = datetime.now(timezone.utc).date()
    for a in all_actions:
        if a.deadline_iso and a.status != "Completed":
            try:
                if datetime.strptime(a.deadline_iso, "%Y-%m-%d").date() < today:
                    overdue_count += 1
            except ValueError:
                pass

    return {
        "metrics": {
            "total_meetings": len(meetings),
            "total_decisions": len(all_decisions),
            "confirmed_decisions": sum(1 for d in all_decisions if d.status == "Confirmed"),
            "total_action_items": len(all_actions),
            "pending_tasks": pending_tasks,
            "completed_tasks": completed_tasks,
            "needs_review": needs_review_count,
            "overdue_tasks": overdue_count,
        },
        "recent_meetings": [serialize_meeting_summary(m) for m in meetings[:6]],
    }


@router.get("/meetings")
def list_meetings(
    search: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
    user: Optional[User] = Depends(resolve_request_user),
):
    q = _owner_filter(db.query(Meeting), Meeting, user)
    if search and search.strip():
        term = f"%{search.strip()}%"
        q = q.filter(
            or_(
                Meeting.title.ilike(term),
                Meeting.short_summary.ilike(term),
                Meeting.topics_json.ilike(term),
                Meeting.participants_json.ilike(term),
            )
        )
    meetings = q.order_by(desc(Meeting.created_at)).all()
    return [serialize_meeting_summary(m) for m in meetings]


@router.get("/meetings/{meeting_id}")
def get_meeting(
    meeting_id: int,
    db: Session = Depends(get_db),
    user: Optional[User] = Depends(resolve_request_user),
):
    meeting = get_owned_meeting(db, meeting_id, user)
    return serialize_meeting_detail(meeting)


@router.delete("/meetings/{meeting_id}")
def delete_meeting(
    meeting_id: int,
    db: Session = Depends(get_db),
    user: Optional[User] = Depends(resolve_request_user),
):
    meeting = get_owned_meeting(db, meeting_id, user)
    db.delete(meeting)
    db.commit()
    return {"deleted": True, "id": meeting_id}


@router.post("/meetings/analyze-text", status_code=status.HTTP_201_CREATED)
def analyze_text_meeting(
    payload: AnalyzeTextRequest,
    db: Session = Depends(get_db),
    user: Optional[User] = Depends(resolve_request_user),
):
    try:
        result = analyze_transcript(
            raw_text=payload.transcript,
            title=payload.title,
            meeting_date=payload.meeting_date,
            provider=payload.provider,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    meeting = _persist_analysis_result(
        db=db,
        title=payload.title,
        meeting_date=payload.meeting_date,
        source_type="demo" if payload.is_demo else "paste",
        result=result,
        user=user,
        is_demo=payload.is_demo,
    )
    return serialize_meeting_detail(meeting)


@router.post("/meetings/analyze-file", status_code=status.HTTP_201_CREATED)
async def analyze_transcript_file(
    title: str = Form(...),
    meeting_date: str = Form(...),
    provider: str = Form("auto"),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: Optional[User] = Depends(resolve_request_user),
):
    filename = _sanitize_filename(file.filename, "transcript.txt")
    ext = Path(filename).suffix.lower()
    if ext not in ALLOWED_TRANSCRIPT_EXTS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '{ext}'. Upload a .txt, .pdf, or .docx transcript.",
        )

    content = await file.read()
    if len(content) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(content) > settings.max_upload_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"File exceeds maximum allowed size of {settings.max_upload_mb} MB.",
        )

    try:
        raw_text = extract_text_from_file(filename, content)
    except Exception as exc:
        raise HTTPException(
            status_code=400,
            detail=f"Could not extract text from '{filename}': {exc}",
        )

    if len(raw_text.strip()) < 20:
        raise HTTPException(
            status_code=400,
            detail="Extracted transcript text is too short or unreadable (check if the PDF is scanned image-only).",
        )

    try:
        result = analyze_transcript(
            raw_text=raw_text,
            title=title,
            meeting_date=meeting_date,
            provider=provider,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    meeting = _persist_analysis_result(
        db=db,
        title=title,
        meeting_date=meeting_date,
        source_type="transcript_file",
        result=result,
        user=user,
        original_filename=filename,
    )
    return serialize_meeting_detail(meeting)


@router.post("/meetings/analyze-audio", status_code=status.HTTP_201_CREATED)
async def analyze_audio_meeting(
    title: str = Form(...),
    meeting_date: str = Form(...),
    provider: str = Form("auto"),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: Optional[User] = Depends(resolve_request_user),
):
    filename = _sanitize_filename(file.filename, "recording.mp3")
    ext = Path(filename).suffix.lower()
    if ext not in ALLOWED_AUDIO_EXTS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported audio/video type '{ext}'. Allowed: .mp3, .wav, .m4a, .mp4.",
        )

    content = await file.read()
    if len(content) == 0:
        raise HTTPException(status_code=400, detail="Uploaded recording is empty.")
    if len(content) > settings.max_upload_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"Recording exceeds maximum allowed size of {settings.max_upload_mb} MB.",
        )

    saved_path = UPLOAD_DIR / f"{uuid.uuid4().hex}{ext}"
    saved_path.write_bytes(content)

    try:
        tx_res = transcribe_audio_file(saved_path, filename)
    except TranscriptionUnavailableError as exc:
        raise HTTPException(
            status_code=503,
            detail={
                "code": "WHISPER_UNAVAILABLE",
                "message": str(exc),
                "whisper_status": exc.details,
                "demo_available": True,
            },
        )
    finally:
        # Clean up temporary recording after processing attempt
        try:
            saved_path.unlink(missing_ok=True)
        except Exception:
            pass

    result = analyze_transcript(
        raw_text=tx_res["transcript_text"],
        title=title,
        meeting_date=meeting_date,
        provider=provider,
    )
    meeting = _persist_analysis_result(
        db=db,
        title=title,
        meeting_date=meeting_date,
        source_type="audio_file",
        result=result,
        user=user,
        original_filename=filename,
        transcription_engine=tx_res["transcription_engine"],
    )
    return serialize_meeting_detail(meeting)


@router.post("/meetings/demo", status_code=status.HTTP_201_CREATED)
def create_demo_meeting(
    sample_id: str = Query(default="q4-product-launch"),
    db: Session = Depends(get_db),
    user: Optional[User] = Depends(resolve_request_user),
):
    sample = next((s for s in SAMPLE_TRANSCRIPTS if s["id"] == sample_id), SAMPLE_TRANSCRIPTS[0])
    result = analyze_transcript(
        raw_text=sample["transcript"],
        title=sample["title"],
        meeting_date=sample["meeting_date"],
        provider="auto",
    )
    meeting = _persist_analysis_result(
        db=db,
        title=sample["title"],
        meeting_date=sample["meeting_date"],
        source_type="demo",
        result=result,
        user=user,
        original_filename=f"{sample['id']}.txt",
        is_demo=True,
    )
    return serialize_meeting_detail(meeting)


@router.post("/meetings/{meeting_id}/regenerate")
def regenerate_meeting_report(
    meeting_id: int,
    payload: RegenerateRequest,
    db: Session = Depends(get_db),
    user: Optional[User] = Depends(resolve_request_user),
):
    """
    Regenerate structured report summaries and highlights directly from the
    HUMAN-REVIEWED decisions, action items, and unresolved points.
    Never overwrites human edits or promotes suggestions to confirmed.
    """
    meeting = get_owned_meeting(db, meeting_id, user)

    active_decisions = [d for d in meeting.decisions if d.status != "Rejected"]
    confirmed_d = [d for d in active_decisions if d.status == "Confirmed"]
    interp_pending = [
        d for d in active_decisions
        if d.classification == "interpretation" and d.status != "Confirmed"
    ]
    active_actions = [a for a in meeting.action_items if a.status != "Rejected"]
    completed_a = [a for a in active_actions if a.status == "Completed"]
    missing_own = sum(1 for a in active_actions if a.owner == OWNER_MISSING)
    missing_dl = sum(1 for a in active_actions if a.deadline == DEADLINE_MISSING)
    active_unresolved = [u for u in meeting.unresolved_points if u.status not in {"Rejected", "Resolved"}]
    participants = _safe_json_loads(meeting.participants_json, [])
    topics = _safe_json_loads(meeting.topics_json, [])

    if payload.refresh_summary:
        topic_str = ", ".join(topics[:4]) if topics else "general discussion"
        meeting.short_summary = (
            f"Updated report for '{meeting.title}' ({meeting.meeting_date}). "
            f"Key topics: {topic_str}. Currently tracking {len(confirmed_d)} confirmed decision(s), "
            f"{len(interp_pending)} interpretation(s) awaiting confirmation, "
            f"{len(active_actions)} active action item(s) ({len(completed_a)} completed), "
            f"and {len(active_unresolved)} open unresolved point(s)."
        )
        highlights = []
        for d in confirmed_d[:3]:
            highlights.append(f"Confirmed Decision: {d.description}")
        for d in interp_pending[:2]:
            highlights.append(f"{INTERPRETATION_LABEL}: {d.description}")
        for a in active_actions[:4]:
            highlights.append(f"Task [{a.status}] ({a.owner}): {a.description} — {a.deadline}")
        for u in active_unresolved[:2]:
            highlights.append(f"Unresolved ({u.point_type}): {u.description}")
        meeting.highlights_json = json.dumps(highlights)

        detailed = (
            f"Report regenerated from human-reviewed records on {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}. "
            f"Participants: {', '.join(participants) if participants else 'Not identified'}. "
            f"Action items missing owner: {missing_own}; missing deadline: {missing_dl}."
        )
        if payload.notes:
            detailed += f" Reviewer notes: {payload.notes.strip()}"
        meeting.detailed_summary = detailed

    meeting.status = "Reviewed"
    meeting.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(meeting)
    return serialize_meeting_detail(meeting)


@router.get("/meetings/{meeting_id}/export/pdf")
def export_meeting_pdf(
    meeting_id: int,
    db: Session = Depends(get_db),
    user: Optional[User] = Depends(resolve_request_user),
):
    meeting = get_owned_meeting(db, meeting_id, user)
    data = serialize_meeting_detail(meeting)
    pdf_bytes = generate_meeting_pdf(data)
    safe_name = "".join(c if c.isalnum() or c in "-_" else "_" for c in meeting.title)[:50] or "meeting"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="MinuteXAI_{safe_name}.pdf"'},
    )


@router.get("/meetings/{meeting_id}/export/csv")
def export_meeting_csv(
    meeting_id: int,
    db: Session = Depends(get_db),
    user: Optional[User] = Depends(resolve_request_user),
):
    meeting = get_owned_meeting(db, meeting_id, user)
    rows = [serialize_action(a, meeting.title, meeting.meeting_date) for a in meeting.action_items]
    csv_text = generate_actions_csv(rows)
    safe_name = "".join(c if c.isalnum() or c in "-_" else "_" for c in meeting.title)[:50] or "meeting"
    return Response(
        content=csv_text,
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="MinuteXAI_Actions_{safe_name}.csv"'},
    )
