from __future__ import annotations

import re
from datetime import datetime, timedelta
from typing import Optional

from dateutil import parser as date_parser

OWNER_MISSING = "Owner not specified"
DEADLINE_MISSING = "Deadline not specified"
INTERPRETATION_LABEL = "Suggested interpretation – needs confirmation"
SUGGESTED_TASK_LABEL = "Suggested task – needs confirmation"
REFERENCE_MISSING = "Reference unavailable – needs review"

STOPWORDS = {
    "the", "a", "an", "to", "of", "in", "on", "for", "and", "or", "is", "are",
    "was", "were", "be", "been", "being", "that", "this", "it", "as", "at",
    "by", "with", "from", "we", "i", "you", "they", "he", "she", "our", "will",
    "should", "could", "would", "can", "may", "might", "have", "has", "had",
    "do", "does", "did", "not", "no", "yes", "if", "so", "but", "about", "into",
}

DEADLINE_CUE_WORDS = re.compile(
    r"\b("
    r"jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|"
    r"aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|"
    r"monday|tuesday|wednesday|thursday|friday|saturday|sunday|"
    r"tomorrow|today|tonight|eod|end of day|end of week|eow|end of month|eom|"
    r"next week|this week|this friday|next monday|next tuesday|next wednesday|"
    r"next thursday|next friday|q[1-4]|in \d+ (?:day|week|month)s?|\d{4}-\d{2}-\d{2}|"
    r"\d{1,2}/\d{1,2}(?:/\d{2,4})?|\d{1,2}(?:st|nd|rd|th)"
    r")\b",
    re.IGNORECASE,
)


def _tokens(text: str) -> set[str]:
    words = re.findall(r"[a-z0-9]+", text.lower())
    return {w for w in words if len(w) > 2 and w not in STOPWORDS}


def normalize_date_from_text(
    phrase: Optional[str], reference_date_str: Optional[str] = None
) -> tuple[str, Optional[str]]:
    """
    Convert an explicitly stated deadline phrase into a standard date format
    when unambiguously understandable. Never invents deadlines.
    """
    if not phrase or not phrase.strip():
        return DEADLINE_MISSING, None

    cleaned = phrase.strip().strip(".,;:")
    low = cleaned.lower()
    if low in {"none", "null", "n/a", "tbd", "unknown", "not specified", DEADLINE_MISSING.lower()}:
        return DEADLINE_MISSING, None

    # Parse meeting anchor date safely
    try:
        anchor = (
            date_parser.parse(reference_date_str, fuzzy=True)
            if reference_date_str
            else datetime.now()
        )
    except Exception:
        anchor = datetime.now()

    # Exact ISO date
    iso_m = re.search(r"\b(\d{4}-\d{2}-\d{2})\b", cleaned)
    if iso_m:
        try:
            dt = datetime.strptime(iso_m.group(1), "%Y-%m-%d")
            return dt.strftime("%Y-%m-%d"), dt.strftime("%Y-%m-%d")
        except ValueError:
            pass

    if low in {"today", "eod", "end of day", "tonight", "by eod", "by end of day", "eod today", "today eod"}:
        iso = anchor.strftime("%Y-%m-%d")
        return iso, iso
    if low in {"tomorrow", "by tomorrow", "tomorrow morning", "tomorrow afternoon", "tomorrow evening", "tomorrow eod"}:
        dt = anchor + timedelta(days=1)
        return dt.strftime("%Y-%m-%d"), dt.strftime("%Y-%m-%d")

    in_m = re.search(r"\bin\s+(\d+)\s+(day|week|month)s?\b", low)
    if in_m:
        n = int(in_m.group(1))
        unit = in_m.group(2)
        days = n if unit == "day" else (n * 7 if unit == "week" else n * 30)
        dt = anchor + timedelta(days=days)
        return dt.strftime("%Y-%m-%d"), dt.strftime("%Y-%m-%d")

    if "end of week" in low or low in {"eow", "by eow", "this week"}:
        days_ahead = (4 - anchor.weekday()) % 7  # Friday
        dt = anchor + timedelta(days=days_ahead)
        return dt.strftime("%Y-%m-%d"), dt.strftime("%Y-%m-%d")

    weekdays = {
        "monday": 0, "tuesday": 1, "wednesday": 2, "thursday": 3,
        "friday": 4, "saturday": 5, "sunday": 6,
    }
    for name, wd in weekdays.items():
        if name in low:
            days_ahead = (wd - anchor.weekday()) % 7
            if days_ahead == 0 and "next " in low:
                days_ahead = 7
            dt = anchor + timedelta(days=days_ahead)
            return dt.strftime("%Y-%m-%d"), dt.strftime("%Y-%m-%d")

    if "next week" in low:
        dt = anchor + timedelta(days=7)
        return f"Week of {dt.strftime('%Y-%m-%d')}", dt.strftime("%Y-%m-%d")

    if "end of month" in low or low in {"eom", "by eom"}:
        next_month = (anchor.replace(day=28) + timedelta(days=4)).replace(day=1)
        dt = next_month - timedelta(days=1)
        return dt.strftime("%Y-%m-%d"), dt.strftime("%Y-%m-%d")

    # Try explicit month-day or numeric date parsing
    if re.search(
        r"(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|\d{1,2}/\d{1,2})",
        low,
    ):
        try:
            dt = date_parser.parse(cleaned, default=anchor, fuzzy=True)
            return dt.strftime("%Y-%m-%d"), dt.strftime("%Y-%m-%d")
        except Exception:
            pass

    # If it contains a genuine quarter/event cue (e.g. "Q3"), preserve verbatim without inventing exact day
    if re.search(r"\bq[1-4]\b", low):
        return cleaned, None

    return DEADLINE_MISSING, None


def find_best_segment(reference_text: str, description: str, segments: list[dict]) -> tuple[Optional[dict], float]:
    """Match an extracted item back to the closest real transcript segment."""
    if not segments:
        return None, 0.0

    ref_clean = (reference_text or "").strip().lower()
    if ref_clean:
        for seg in segments:
            seg_low = seg["text"].lower()
            if ref_clean in seg_low or (len(seg_low) > 20 and seg_low in ref_clean):
                return seg, 1.0

    query_tokens = _tokens(reference_text) | _tokens(description)
    if not query_tokens:
        return None, 0.0

    best_seg = None
    best_score = 0.0
    for seg in segments:
        seg_tokens = _tokens(seg["text"])
        if not seg_tokens:
            continue
        overlap = len(query_tokens & seg_tokens)
        score = overlap / max(1, min(len(query_tokens), len(seg_tokens)))
        if score > best_score:
            best_score = score
            best_seg = seg

    if best_score >= 0.35:
        return best_seg, round(best_score, 2)
    return None, round(best_score, 2)


def validate_and_ground_analysis(
    raw_result: dict,
    segments: list[dict],
    participants: list[str],
    meeting_date: str,
) -> dict:
    """
    Mandatory accuracy guardrail layer applied to EVERY analysis output (LLM or NLP).
    Enforces all 8 accuracy rules from the specification.
    """
    warnings: list[str] = list(raw_result.get("warnings") or [])
    known_names_lower = {p.lower(): p for p in participants if p and p != "Unknown Speaker"}
    known_first_names = {}
    for p in participants:
        if p and p != "Unknown Speaker":
            first = p.split()[0].lower()
            known_first_names[first] = p

    raw_transcript_lower = " ".join(s["text"] for s in segments).lower()

    # 1. Validate Decisions
    validated_decisions: list[dict] = []
    for d in raw_result.get("decisions") or []:
        desc = (d.get("description") or "").strip()
        if not desc:
            continue
        ref = (d.get("transcript_reference") or "").strip()
        seg, score = find_best_segment(ref, desc, segments)
        classification = d.get("classification", "explicit").lower()
        if classification not in {"explicit", "interpretation"}:
            classification = "interpretation"

        confidence = float(d.get("confidence", score if score else 0.6))
        confidence = max(0.0, min(1.0, round(confidence, 2)))

        if seg:
            ref_text = ref if (ref and ref.lower() in seg["text"].lower()) else seg["text"]
            ref_status = "Verified"
            seg_id = seg["segment_id"]
            speaker = d.get("speaker") or seg["speaker"]
            timestamp = d.get("timestamp") or seg.get("timestamp")
        else:
            ref_text = ref or ""
            ref_status = REFERENCE_MISSING
            seg_id = None
            speaker = d.get("speaker")
            timestamp = d.get("timestamp")
            confidence = min(confidence, 0.45)

        # Rule 3 & 8: Interpretations are NEVER auto-confirmed!
        if classification == "interpretation":
            interp_label = INTERPRETATION_LABEL
            status = "Needs Review"
        else:
            interp_label = None
            # Even explicit decisions default to Needs Review if unverified or low confidence
            if ref_status == "Verified" and confidence >= 0.72:
                status = d.get("status") if d.get("status") in {"Needs Review", "Confirmed"} else "Needs Review"
            else:
                status = "Needs Review"

        validated_decisions.append(
            {
                "description": desc,
                "classification": classification,
                "interpretation_label": interp_label,
                "status": status,
                "confidence": confidence,
                "transcript_reference": ref_text,
                "reference_status": ref_status,
                "segment_id": seg_id,
                "speaker": speaker if speaker and speaker != "Unknown Speaker" else None,
                "timestamp": timestamp,
                "notes": d.get("notes"),
            }
        )

    # 2. Validate Action Items
    validated_actions: list[dict] = []
    for a in raw_result.get("action_items") or []:
        desc = (a.get("description") or "").strip()
        if not desc:
            continue
        ref = (a.get("transcript_reference") or "").strip()
        seg, score = find_best_segment(ref, desc, segments)

        if seg:
            ref_text = ref if (ref and ref.lower() in seg["text"].lower()) else seg["text"]
            ref_status = "Verified"
            seg_id = seg["segment_id"]
            speaker = seg["speaker"]
            timestamp = seg.get("timestamp")
            context_text = seg["text"]
        else:
            ref_text = ref or ""
            ref_status = REFERENCE_MISSING
            seg_id = None
            speaker = a.get("speaker")
            timestamp = a.get("timestamp")
            context_text = ref

        # Rule 4: Validate owner actually exists in transcript/speakers or normalize to missing
        raw_owner = (a.get("owner") or "").strip()
        owner = OWNER_MISSING
        if raw_owner and raw_owner.lower() not in {
            "unknown", "none", "null", "n/a", "tbd", "someone", "team", "all",
            OWNER_MISSING.lower(), "unassigned", "not specified",
        }:
            rl = raw_owner.lower()
            if rl in known_names_lower:
                owner = known_names_lower[rl]
            elif rl in known_first_names:
                owner = known_first_names[rl]
            elif rl in raw_transcript_lower or (speaker and rl == speaker.lower()):
                owner = raw_owner
            else:
                warnings.append(
                    f"Flagged unverified owner '{raw_owner}' on task '{desc[:50]}...' — reset to '{OWNER_MISSING}'."
                )
                owner = OWNER_MISSING

        # Rule 5: Validate deadline actually grounded in context text
        raw_deadline = (a.get("deadline") or "").strip()
        deadline = DEADLINE_MISSING
        deadline_iso: Optional[str] = None
        if raw_deadline and raw_deadline.lower() not in {
            "none", "null", "n/a", "tbd", "unknown", DEADLINE_MISSING.lower(), "not specified"
        }:
            has_cue_in_ctx = bool(DEADLINE_CUE_WORDS.search(context_text or ""))
            has_raw_in_tx = raw_deadline.lower() in raw_transcript_lower
            if has_cue_in_ctx or has_raw_in_tx:
                deadline, deadline_iso = normalize_date_from_text(raw_deadline, meeting_date)
                # Also accept ISO already matching a cue in context
                if deadline == DEADLINE_MISSING and re.match(r"^\d{4}-\d{2}-\d{2}$", raw_deadline) and has_cue_in_ctx:
                    deadline = raw_deadline
                    deadline_iso = raw_deadline
            else:
                warnings.append(
                    f"Prevented ungrounded deadline '{raw_deadline}' on task '{desc[:50]}...' — reset to '{DEADLINE_MISSING}'."
                )

        priority = (a.get("priority") or "Medium").capitalize()
        if priority not in {"High", "Medium", "Low"}:
            priority = "Medium"

        is_suggested = bool(a.get("is_ai_suggested", False))
        confidence = float(a.get("confidence", score if score else 0.65))
        confidence = max(0.0, min(1.0, round(confidence, 2)))

        # Rule 7: Missing owner/deadline or unverified ref -> Needs Review
        if (
            ref_status != "Verified"
            or is_suggested
            or owner == OWNER_MISSING
            or confidence < 0.72
        ):
            status = "Needs Review"
        else:
            status = "Pending"

        validated_actions.append(
            {
                "description": desc,
                "owner": owner,
                "deadline": deadline,
                "deadline_iso": deadline_iso,
                "priority": priority,
                "status": status,
                "is_ai_suggested": is_suggested,
                "confidence": confidence,
                "transcript_reference": ref_text,
                "reference_status": ref_status,
                "segment_id": seg_id,
                "speaker": speaker if speaker and speaker != "Unknown Speaker" else None,
                "timestamp": timestamp,
            }
        )

    # 3. Validate Unresolved Points
    validated_unresolved: list[dict] = []
    for u in raw_result.get("unresolved_points") or []:
        desc = (u.get("description") or "").strip()
        if not desc:
            continue
        ref = (u.get("transcript_reference") or "").strip()
        seg, _score = find_best_segment(ref, desc, segments)
        if seg:
            ref_text = ref if (ref and ref.lower() in seg["text"].lower()) else seg["text"]
            ref_status = "Verified"
            seg_id = seg["segment_id"]
            speaker = seg["speaker"]
            timestamp = seg.get("timestamp")
        else:
            ref_text = ref or ""
            ref_status = REFERENCE_MISSING
            seg_id = None
            speaker = u.get("speaker")
            timestamp = u.get("timestamp")

        ptype = u.get("point_type") or "Open Question"
        if ptype not in {"Open Question", "Disagreement", "Pending Decision", "Follow-up Needed"}:
            ptype = "Open Question"

        validated_unresolved.append(
            {
                "description": desc,
                "point_type": ptype,
                "status": "Needs Review",
                "transcript_reference": ref_text,
                "reference_status": ref_status,
                "segment_id": seg_id,
                "speaker": speaker if speaker and speaker != "Unknown Speaker" else None,
                "timestamp": timestamp,
            }
        )

    return {
        "short_summary": (raw_result.get("short_summary") or "").strip(),
        "detailed_summary": (raw_result.get("detailed_summary") or "").strip(),
        "topics": list(dict.fromkeys([t.strip() for t in (raw_result.get("topics") or []) if t and t.strip()])),
        "highlights": [h.strip() for h in (raw_result.get("highlights") or []) if h and h.strip()],
        "participants": participants,
        "decisions": validated_decisions,
        "action_items": validated_actions,
        "unresolved_points": validated_unresolved,
        "warnings": list(dict.fromkeys(warnings)),
    }
