from __future__ import annotations

import json
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import desc
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import EvaluationResult, User
from app.schemas import EvaluationRunRequest
from app.security import get_optional_user
from app.services.analysis_engine import analyze_transcript
from app.services.evaluation_service import evaluate_extraction

router = APIRouter(prefix="/api/evaluation", tags=["Evaluation"])


def _serialize_eval(ev: EvaluationResult) -> dict:
    return {
        "id": ev.id,
        "title": ev.title,
        "transcript_text": ev.transcript_text,
        "ground_truth": json.loads(ev.ground_truth_json),
        "predicted": json.loads(ev.predicted_json),
        "metrics": json.loads(ev.metrics_json),
        "analysis_engine": ev.analysis_engine,
        "created_at": ev.created_at.isoformat() if ev.created_at else None,
    }


@router.get("")
def list_evaluations(db: Session = Depends(get_db)):
    rows = db.query(EvaluationResult).order_by(desc(EvaluationResult.created_at)).limit(25).all()
    return [_serialize_eval(r) for r in rows]


@router.post("/run", status_code=status.HTTP_201_CREATED)
def run_evaluation(
    payload: EvaluationRunRequest,
    db: Session = Depends(get_db),
    user: User | None = Depends(get_optional_user),
):
    meeting_date = payload.meeting_date or datetime.now(timezone.utc).strftime("%Y-%m-%d")
    try:
        analysis_out = analyze_transcript(
            raw_text=payload.transcript,
            title=payload.title,
            meeting_date=meeting_date,
            provider=payload.provider,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    pred = analysis_out["analysis"]
    # Compare explicit decisions vs ground-truth decisions (also allow interpretations? Keep explicit only to match accuracy rule #8!)
    pred_explicit_decisions = [
        d for d in pred["decisions"] if d.get("classification") == "explicit"
    ]
    gt_actions = [a.model_dump() for a in payload.ground_truth_action_items]
    gt_decisions = [d.strip() for d in payload.ground_truth_decisions if d.strip()]

    metrics = evaluate_extraction(
        gt_decisions=gt_decisions,
        pred_decisions=pred_explicit_decisions,
        gt_actions=gt_actions,
        pred_actions=pred["action_items"],
        threshold=payload.similarity_threshold,
    )

    predicted_bundle = {
        "decisions": pred_explicit_decisions,
        "interpretations": [d for d in pred["decisions"] if d.get("classification") == "interpretation"],
        "action_items": pred["action_items"],
    }
    gt_bundle = {
        "decisions": gt_decisions,
        "action_items": gt_actions,
    }

    ev = EvaluationResult(
        user_id=user.id if user else None,
        title=payload.title.strip() or "Evaluation Run",
        transcript_text=payload.transcript,
        ground_truth_json=json.dumps(gt_bundle),
        predicted_json=json.dumps(predicted_bundle),
        metrics_json=json.dumps(metrics),
        analysis_engine=analysis_out["analysis_engine"],
    )
    db.add(ev)
    db.commit()
    db.refresh(ev)
    return _serialize_eval(ev)


@router.delete("/{eval_id}")
def delete_evaluation(eval_id: int, db: Session = Depends(get_db)):
    ev = db.query(EvaluationResult).filter(EvaluationResult.id == eval_id).first()
    if not ev:
        raise HTTPException(status_code=404, detail="Evaluation record not found.")
    db.delete(ev)
    db.commit()
    return {"deleted": True, "id": eval_id}
