from __future__ import annotations

from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import ActionItem, Decision, Meeting, UnresolvedPoint, User
from app.routers.meetings import (
    _owner_filter,
    get_owned_meeting,
    serialize_action,
    serialize_decision,
    serialize_unresolved,
)
from app.security import resolve_request_user
from app.schemas import (
    ActionItemCreate,
    ActionItemUpdate,
    DecisionCreate,
    DecisionUpdate,
    UnresolvedUpdate,
)
from app.services.pdf_service import generate_actions_csv
from app.services.validator import (
    DEADLINE_MISSING,
    INTERPRETATION_LABEL,
    OWNER_MISSING,
    normalize_date_from_text,
)

router = APIRouter(prefix="/api", tags=["Review & Action Items"])


# --- Decisions ---
@router.post("/meetings/{meeting_id}/decisions", status_code=status.HTTP_201_CREATED)
def add_decision(
    meeting_id: int,
    payload: DecisionCreate,
    db: Session = Depends(get_db),
    user: Optional[User] = Depends(resolve_request_user),
):
    meeting = get_owned_meeting(db, meeting_id, user)
    classification = payload.classification if payload.classification in {"explicit", "interpretation"} else "explicit"
    d = Decision(
        meeting_id=meeting_id,
        description=payload.description.strip(),
        classification=classification,
        interpretation_label=INTERPRETATION_LABEL if classification == "interpretation" else None,
        status=payload.status if payload.status in {"Confirmed", "Needs Review", "Rejected"} else "Confirmed",
        confidence=1.0,
        transcript_reference=payload.transcript_reference.strip(),
        reference_status="Verified" if payload.transcript_reference.strip() else "Manually added",
        segment_id=payload.segment_id,
        speaker=payload.speaker,
        timestamp=payload.timestamp,
        notes=payload.notes,
    )
    db.add(d)
    db.commit()
    db.refresh(d)
    return serialize_decision(d)


@router.patch("/decisions/{decision_id}")
def update_decision(
    decision_id: int,
    payload: DecisionUpdate,
    db: Session = Depends(get_db),
    user: Optional[User] = Depends(resolve_request_user),
):
    q = db.query(Decision).join(Meeting, Decision.meeting_id == Meeting.id).filter(Decision.id == decision_id)
    d = _owner_filter(q, Meeting, user).first()
    if not d:
        raise HTTPException(status_code=404, detail="Decision not found.")
    if payload.description is not None:
        d.description = payload.description.strip()
    if payload.classification is not None and payload.classification in {"explicit", "interpretation"}:
        d.classification = payload.classification
        d.interpretation_label = (
            INTERPRETATION_LABEL if payload.classification == "interpretation" else None
        )
    if payload.status is not None and payload.status in {"Confirmed", "Needs Review", "Rejected"}:
        d.status = payload.status
    if payload.notes is not None:
        d.notes = payload.notes
    if payload.transcript_reference is not None:
        d.transcript_reference = payload.transcript_reference.strip()
    db.commit()
    db.refresh(d)
    return serialize_decision(d)


@router.delete("/decisions/{decision_id}")
def delete_decision(
    decision_id: int,
    db: Session = Depends(get_db),
    user: Optional[User] = Depends(resolve_request_user),
):
    q = db.query(Decision).join(Meeting, Decision.meeting_id == Meeting.id).filter(Decision.id == decision_id)
    d = _owner_filter(q, Meeting, user).first()
    if not d:
        raise HTTPException(status_code=404, detail="Decision not found.")
    db.delete(d)
    db.commit()
    return {"deleted": True, "id": decision_id}


# --- Action Items (Global + Per Meeting) ---
@router.get("/action-items")
def list_action_items(
    owner: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    item_status: Optional[str] = Query(default=None, alias="status"),
    search: Optional[str] = Query(default=None),
    meeting_id: Optional[int] = Query(default=None),
    sort_by: str = Query(default="deadline_asc"),
    db: Session = Depends(get_db),
    user: Optional[User] = Depends(resolve_request_user),
):
    q = _owner_filter(db.query(ActionItem).join(Meeting, ActionItem.meeting_id == Meeting.id), Meeting, user)
    if meeting_id is not None:
        q = q.filter(ActionItem.meeting_id == meeting_id)
    if owner and owner.strip() and owner != "All":
        q = q.filter(ActionItem.owner == owner.strip())
    if priority and priority.strip() and priority != "All":
        q = q.filter(ActionItem.priority == priority.strip())
    if item_status and item_status.strip() and item_status != "All":
        q = q.filter(ActionItem.status == item_status.strip())
    if search and search.strip():
        term = f"%{search.strip()}%"
        q = q.filter(ActionItem.description.ilike(term))

    items = q.all()
    serialized = [serialize_action(a, a.meeting.title, a.meeting.meeting_date) for a in items]

    if sort_by == "deadline_asc":
        serialized.sort(key=lambda x: (x["deadline_iso"] is None, x["deadline_iso"] or "9999-12-31"))
    elif sort_by == "deadline_desc":
        serialized.sort(key=lambda x: (x["deadline_iso"] is None, x["deadline_iso"] or ""), reverse=False)
        with_dl = [x for x in serialized if x["deadline_iso"]]
        without_dl = [x for x in serialized if not x["deadline_iso"]]
        with_dl.sort(key=lambda x: x["deadline_iso"], reverse=True)
        serialized = with_dl + without_dl
    elif sort_by == "priority":
        rank = {"High": 0, "Medium": 1, "Low": 2}
        serialized.sort(key=lambda x: rank.get(x["priority"], 1))
    else:
        serialized.sort(key=lambda x: x["created_at"] or "", reverse=True)

    owners_q = _owner_filter(db.query(ActionItem).join(Meeting, ActionItem.meeting_id == Meeting.id), Meeting, user)
    owners = sorted({a.owner for a in owners_q.all() if a.owner})
    return {"items": serialized, "owners": owners}


@router.get("/action-items/export/csv")
def export_all_actions_csv(
    db: Session = Depends(get_db),
    user: Optional[User] = Depends(resolve_request_user),
):
    q = _owner_filter(db.query(ActionItem).join(Meeting, ActionItem.meeting_id == Meeting.id), Meeting, user)
    items = q.all()
    rows = [serialize_action(a, a.meeting.title, a.meeting.meeting_date) for a in items]
    return Response(
        content=generate_actions_csv(rows),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="MinuteXAI_All_Action_Items.csv"'},
    )


@router.post("/action-items", status_code=status.HTTP_201_CREATED)
def create_action_item(
    payload: ActionItemCreate,
    db: Session = Depends(get_db),
    user: Optional[User] = Depends(resolve_request_user),
):
    meeting = None
    if payload.meeting_id is not None:
        meeting = get_owned_meeting(db, payload.meeting_id, user)
    else:
        meeting = _owner_filter(db.query(Meeting), Meeting, user).order_by(Meeting.created_at.desc()).first()
        if not meeting:
            raise HTTPException(
                status_code=400,
                detail="Please analyze a meeting first before adding action items.",
            )

    owner = payload.owner.strip() or OWNER_MISSING
    dl_raw = payload.deadline.strip() or DEADLINE_MISSING
    if dl_raw == DEADLINE_MISSING:
        dl_fmt, dl_iso = DEADLINE_MISSING, None
    else:
        dl_fmt, dl_iso = normalize_date_from_text(dl_raw, meeting.meeting_date)
        if dl_fmt == DEADLINE_MISSING:
            dl_fmt = dl_raw

    item = ActionItem(
        meeting_id=meeting.id,
        description=payload.description.strip(),
        owner=owner,
        deadline=dl_fmt,
        deadline_iso=dl_iso,
        priority=payload.priority if payload.priority in {"High", "Medium", "Low"} else "Medium",
        status=payload.status if payload.status in {"Pending", "Confirmed", "Needs Review", "Completed", "Rejected"} else "Pending",
        is_ai_suggested=False,
        confidence=1.0,
        transcript_reference=payload.transcript_reference.strip(),
        reference_status="Verified" if payload.transcript_reference.strip() else "Manually added",
        segment_id=payload.segment_id,
        speaker=payload.speaker,
        timestamp=payload.timestamp,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return serialize_action(item, meeting.title, meeting.meeting_date)


@router.patch("/action-items/{item_id}")
def update_action_item(
    item_id: int,
    payload: ActionItemUpdate,
    db: Session = Depends(get_db),
    user: Optional[User] = Depends(resolve_request_user),
):
    q = db.query(ActionItem).join(Meeting, ActionItem.meeting_id == Meeting.id).filter(ActionItem.id == item_id)
    item = _owner_filter(q, Meeting, user).first()
    if not item:
        raise HTTPException(status_code=404, detail="Action item not found.")

    meeting = item.meeting
    if payload.description is not None:
        item.description = payload.description.strip()
    if payload.owner is not None:
        item.owner = payload.owner.strip() or OWNER_MISSING
    if payload.deadline is not None:
        dl_raw = payload.deadline.strip() or DEADLINE_MISSING
        if dl_raw.lower() in {"", "none", "tbd", DEADLINE_MISSING.lower()}:
            item.deadline = DEADLINE_MISSING
            item.deadline_iso = None
        else:
            fmt, iso = normalize_date_from_text(dl_raw, meeting.meeting_date if meeting else None)
            item.deadline = fmt if fmt != DEADLINE_MISSING else dl_raw
            item.deadline_iso = iso
    if payload.priority is not None and payload.priority in {"High", "Medium", "Low"}:
        item.priority = payload.priority
    if payload.status is not None and payload.status in {
        "Pending", "Confirmed", "Needs Review", "Completed", "Rejected"
    }:
        item.status = payload.status
    if payload.transcript_reference is not None:
        item.transcript_reference = payload.transcript_reference.strip()
    item.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(item)
    return serialize_action(item, meeting.title if meeting else "", meeting.meeting_date if meeting else "")


@router.delete("/action-items/{item_id}")
def delete_action_item(
    item_id: int,
    db: Session = Depends(get_db),
    user: Optional[User] = Depends(resolve_request_user),
):
    q = db.query(ActionItem).join(Meeting, ActionItem.meeting_id == Meeting.id).filter(ActionItem.id == item_id)
    item = _owner_filter(q, Meeting, user).first()
    if not item:
        raise HTTPException(status_code=404, detail="Action item not found.")
    db.delete(item)
    db.commit()
    return {"deleted": True, "id": item_id}


# --- Unresolved Points ---
@router.patch("/unresolved/{point_id}")
def update_unresolved_point(
    point_id: int,
    payload: UnresolvedUpdate,
    db: Session = Depends(get_db),
    user: Optional[User] = Depends(resolve_request_user),
):
    q = db.query(UnresolvedPoint).join(Meeting, UnresolvedPoint.meeting_id == Meeting.id).filter(UnresolvedPoint.id == point_id)
    u = _owner_filter(q, Meeting, user).first()
    if not u:
        raise HTTPException(status_code=404, detail="Unresolved point not found.")
    if payload.description is not None:
        u.description = payload.description.strip()
    if payload.point_type is not None:
        u.point_type = payload.point_type
    if payload.status is not None and payload.status in {"Confirmed", "Needs Review", "Resolved", "Rejected"}:
        u.status = payload.status
    db.commit()
    db.refresh(u)
    return serialize_unresolved(u)
