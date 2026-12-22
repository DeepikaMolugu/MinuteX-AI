from __future__ import annotations

import json
import re
from collections import Counter
from typing import Optional

import httpx

from app.config import settings
from app.services.transcript_parser import parse_transcript
from app.services.validator import (
    DEADLINE_MISSING,
    INTERPRETATION_LABEL,
    OWNER_MISSING,
    STOPWORDS,
    normalize_date_from_text,
    validate_and_ground_analysis,
)

# --- Deterministic NLP Patterns ---
EXPLICIT_DECISION_PATTERNS = [
    re.compile(r"\b(?:we(?:'ve| have)?\s+(?:decided|agreed|approved|confirmed|resolved|finalized|chosen|selected))\b", re.I),
    re.compile(r"\b(?:decision(?:\s+is|\s+made)?\s*:|it(?:'s| is)\s+(?:decided|agreed|approved|confirmed|final))\b", re.I),
    re.compile(r"\b(?:let's\s+(?:go with|proceed with|lock in|move forward with|stick with|adopt|ship|launch on|use))\b", re.I),
    re.compile(r"\b(?:approved|finalized|signed off|consensus is)\b", re.I),
]

INTERPRETATION_PATTERNS = [
    re.compile(
        r"\b(?:"
        r"sounds like we(?:'ll| should| are going to)|"
        r"looks like we(?:'re| will)|"
        r"we (?:could|might|may) (?:consider|use|try|adopt|go with|switch to|move to)|"
        r"we should consider|"
        r"maybe we (?:should|can|could)|"
        r"i (?:suggest|recommend|propose)(?: that)?|"
        r"one (?:option|idea) is|"
        r"what if we|"
        r"probably|presumably|i assume|i think we'll|seems like|leaning toward|tentatively|might go with|most likely"
        r")\b",
        re.I,
    ),
]

ACTION_PATTERNS = [
    re.compile(r"\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)\s+(?:will|to|should|needs? to|is going to|can|shall|'ll)\s+([^.!?;]+)", re.I),
    re.compile(r"\b(?:i(?:'ll| will| can| am going to)|let me)\s+([^.!?;]+)", re.I),
    re.compile(r"\b(?:action item|todo|to-do|follow[- ]up)\s*:?\s*([^.!?;]+)", re.I),
    re.compile(r"\b(?:someone|we)\s+(?:needs? to|should|must|will have to|ought to)\s+([^.!?;]+)", re.I),
    re.compile(r"\b(?:please|can you|could you)\s+([^.!?]+)", re.I),
]

TASK_VERBS = {
    "send", "share", "prepare", "create", "build", "update", "review", "fix",
    "draft", "write", "schedule", "set", "organize", "finalize", "deploy", "test",
    "check", "investigate", "follow", "contact", "email", "message", "notify",
    "publish", "submit", "design", "audit", "document", "research", "verify",
    "implement", "configure", "migrate", "benchmark", "present", "deliver",
    "approve", "coordinate", "reach", "confirm", "upload", "export", "clean",
    "add", "remove", "refactor", "ship", "launch", "run", "complete", "finish",
    "book", "arrange", "circulate", "compile", "summarize", "assign",
}

DEADLINE_EXTRACT_PATTERNS = [
    re.compile(r"\b(?:by|before|due|until|on)\s+(\d{4}-\d{2}-\d{2})\b", re.I),
    re.compile(r"\b(?:by|before|due|until|on)\s+((?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+\d{4})?)\b", re.I),
    re.compile(r"\b((?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+\d{4})?)\b", re.I),
    re.compile(r"\b(?:by|before|due|until|on)\s+(end of (?:day|week|month)|eod today|eod|eow|eom|tomorrow(?: (?:morning|afternoon|evening|eod))?|today|tonight|next (?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|week)|this (?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|week)|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b", re.I),
    re.compile(r"\b(end of (?:day|week|month)|eod today|eod|eow|eom|tomorrow(?: (?:morning|afternoon|evening|eod))?|today|next (?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|week)|this (?:friday|monday|tuesday|wednesday|thursday|week))\b", re.I),
    re.compile(r"\b(in\s+\d+\s+(?:day|week|month)s?)\b", re.I),
    re.compile(r"\b(\d{4}-\d{2}-\d{2})\b"),
    re.compile(r"\b(\d{1,2}/\d{1,2}(?:/\d{2,4})?)\b"),
]

# Remove inline/trailing deadline phrases and priority tags from task titles
# while preserving the core actionable verb/object (e.g. "and share the latency report").
STRIP_DEADLINE_CLAUSE_RE = re.compile(
    r"\s*(?:,\s*)?\b(?:by|before|due|until|on)\s+"
    r"(?:"
    r"\d{4}-\d{2}-\d{2}"
    r"|\d{1,2}/\d{1,2}(?:/\d{2,4})?"
    r"|(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+\d{4})?"
    r"|end of (?:day|week|month)|eod today|eod|eow|eom"
    r"|tomorrow(?: (?:morning|afternoon|evening|eod))?|today|tonight"
    r"|(?:next|this)\s+(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|week)"
    r"|monday|tuesday|wednesday|thursday|friday|saturday|sunday"
    r"|launch|release"
    r")\b(?:\s+at\s+\d{1,2}(?::\d{2})?\s*(?:am|pm)?(?:\s+[A-Z]{2,4})?)?",
    re.IGNORECASE,
)

STRIP_TRAILING_IN_DURATION_RE = re.compile(
    r"\s+\b(?:in\s+\d+\s+(?:day|week|month)s?|tomorrow(?: (?:morning|afternoon|evening|eod))?|today|tonight|eod|eow|eom)\b(?=\s*(?:$|[.,;]))",
    re.IGNORECASE,
)

STRIP_PRIORITY_PHRASE_RE = re.compile(
    r"\s+\bas\s+a\s+(?:high|medium|low|top|urgent)\s+priority(?:\s+task|\s+item|\s+blocker)?\b",
    re.IGNORECASE,
)

POLITE_REQUEST_NOISE_RE = re.compile(
    r"\b(?:when you get a chance|if you don't mind|could you tell me|can you explain|do you know|are you able to)\b",
    re.IGNORECASE,
)

PRIORITY_HIGH_RE = re.compile(r"\b(urgent|asap|critical|blocker|blocking|immediately|high priority|top priority|p0|p1|must have|crucial|today|eod)\b", re.I)
PRIORITY_LOW_RE = re.compile(r"\b(low priority|whenever|nice to have|later|eventually|no rush|p3|minor)\b", re.I)

DISAGREEMENT_RE = re.compile(r"\b(disagree|push back|concern(?:ed)?|risk|not sure about|i worry|skeptical|conflict|however|on the other hand|blocked on|hold off|wait until|still debating)\b", re.I)
PENDING_DECISION_RE = re.compile(r"\b(tbd|to be determined|haven't decided|not decided|still open|unresolved|revisit|table this|park this|decide later|next meeting|pending approval|waiting for|need more (?:info|data|clarity))\b", re.I)

HOUSEKEEPING_QUESTION_RE = re.compile(
    r"\b("
    r"switch on (?:your|the) (?:camera|cam|mic|microphone|video)|"
    r"turn on (?:your|the) (?:camera|cam|mic|microphone|video)|"
    r"camera (?:on|off|please|piece)|"
    r"unmute yourself|please unmute|mute yourself|"
    r"raise your hand|lower your hand|"
    r"can you hear me|am i audible|are you able to hear|"
    r"can (?:you|everyone) see my screen|"
    r"how (?:are )?we (?:are )?going to start|"
    r"are we ready to start|shall we (?:start|begin)|"
    r"sounds good|makes sense|any other questions"
    r")\b",
    re.I,
)


def _extract_deadline_phrase(text: str) -> Optional[str]:
    for pat in DEADLINE_EXTRACT_PATTERNS:
        m = pat.search(text)
        if m:
            return m.group(1).strip()
    return None


def _clean_task_title(raw_task: str) -> str:
    """Strip trailing/inline deadline and priority boilerplate from task titles cleanly."""
    t = re.sub(r"\s+", " ", raw_task).strip(" .,:;-")
    t = re.sub(r"^please\s+", "", t, flags=re.I)
    t = STRIP_PRIORITY_PHRASE_RE.sub("", t)
    t = STRIP_DEADLINE_CLAUSE_RE.sub("", t)
    t = STRIP_TRAILING_IN_DURATION_RE.sub("", t)
    # Remove any dangling connector/whitespace left behind
    t = re.sub(r"\s+(?:and|or|to|for|by|before|on|due|until)\s*$", "", t, flags=re.I)
    t = re.sub(r"\s{2,}", " ", t).strip(" .,:;-")
    return (t[0].upper() + t[1:]) if t else ""


def _detect_priority(text: str) -> str:
    if PRIORITY_HIGH_RE.search(text):
        return "High"
    if PRIORITY_LOW_RE.search(text):
        return "Low"
    return "Medium"


def _match_known_speaker(candidate: str, participants: list[str]) -> Optional[str]:
    c_low = candidate.strip().lower()
    if c_low in {"we", "someone", "team", "everyone", "anybody", "they", "it", "this", "that", "there", "he", "she", "you"}:
        return None
    for p in participants:
        if p.lower() == c_low:
            return p
    for p in participants:
        if p.split()[0].lower() == c_low:
            return p
    # If capitalized single first name looks like a real person mentioned in meeting
    if re.match(r"^[A-Z][a-z]{2,18}(?:\s+[A-Z][a-z]{2,18})?$", candidate.strip()):
        if c_low not in {
            "action", "item", "decision", "meeting", "project", "feature", "client",
            "customer", "product", "design", "backend", "frontend", "server", "api",
            "database", "report", "launch", "release", "budget", "timeline", "security",
            "marketing", "sales", "support", "please", "thanks", "maybe", "sounds",
            "looks", "next", "monday", "tuesday", "wednesday", "thursday", "friday",
            "saturday", "sunday", "today", "tomorrow", "january", "february", "march",
            "april", "may", "june", "july", "august", "september", "october", "november", "december",
        }:
            return candidate.strip()
    return None


def _extract_topics(segments: list[dict], max_topics: int = 5) -> list[str]:
    bigrams: Counter[str] = Counter()
    words: Counter[str] = Counter()
    extra_stop = {
        "yeah", "okay", "sure", "right", "great", "good", "well", "just", "like",
        "know", "think", "going", "need", "needs", "want", "make", "also", "then", "there",
        "here", "really", "actually", "maybe", "let", "got", "get", "take", "send",
        "share", "check", "update", "review", "work", "time", "week", "today", "tomorrow",
        "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday",
        "before", "after", "next", "last", "very", "much", "more", "some", "other",
        "agreed", "decided", "still", "first", "second", "third", "back", "into",
        "over", "under", "speaker", "unknown", "everyone", "everybody", "guys", "team",
        "meeting", "will",
        # Spoken pronouns, possessives, fillers & call-housekeeping noise
        "your", "yours", "their", "theirs", "ours", "his", "her", "hers", "its", "mine",
        "who", "whom", "whose", "what", "which", "when", "where", "why", "how",
        "all", "any", "both", "each", "few", "many", "most", "such", "only", "own",
        "same", "too", "than", "now", "yes", "hello", "hey", "morning", "afternoon",
        "evening", "please", "piece", "thank", "thanks", "sorry", "come", "look", "feel",
        "switch", "switched", "turn", "raise", "raised", "hand", "hands", "camera",
        "cameras", "mic", "microphone", "mute", "unmute", "video", "audio", "screen",
        "zoom", "call", "start", "starting", "tell", "told", "say", "said", "says",
        "talk", "talking", "give", "given", "read", "must", "even", "because", "about",
        "one", "two", "people", "person", "thing", "things", "way", "point", "points",
    }
    for seg in segments:
        toks = [
            w for w in re.findall(r"[a-z][a-z\-]{2,}", seg["text"].lower())
            if w not in STOPWORDS and w not in extra_stop
        ]
        words.update(toks)
        for i in range(len(toks) - 1):
            bigrams[f"{toks[i]} {toks[i+1]}"] += 1

    topics = []
    for bg, cnt in bigrams.most_common(10):
        if cnt >= 2:
            topics.append(bg.title())
        if len(topics) >= max_topics:
            break
    for w, cnt in words.most_common(12):
        if len(topics) >= max_topics:
            break
        label = w.replace("-", " ").title()
        if not any(w in t.lower() for t in topics) and cnt >= 2:
            topics.append(label)
    if not topics:
        topics = [w.title() for w, _ in words.most_common(3)]
    return topics or ["General Discussion"]


def _split_sentences(text: str) -> list[str]:
    parts = re.split(r"(?<=[.!?])\s+", text.strip())
    return [p.strip() for p in parts if len(p.strip()) > 6]


def run_local_nlp_analysis(parsed: dict, title: str, meeting_date: str) -> dict:
    """
    Genuine deterministic NLP transcript analyzer.
    Extracts grounded summary, topics, explicit decisions, suggested interpretations,
    action items with owner/deadline resolution, and unresolved discussion points.
    """
    segments = parsed["segments"]
    participants = parsed["participants"]
    decisions: list[dict] = []
    action_items: list[dict] = []
    unresolved_points: list[dict] = []
    seen_decisions: set[str] = set()
    seen_actions: set[str] = set()
    seen_unresolved: set[str] = set()

    for idx, seg in enumerate(segments):
        speaker = seg["speaker"]
        ts = seg.get("timestamp")
        sentences = _split_sentences(seg["text"])
        if not sentences:
            continue

        for s in sentences:
            s_low = s.lower()

            # 1. Explicit Decisions vs Suggested Interpretations
            is_explicit = any(p.search(s) for p in EXPLICIT_DECISION_PATTERNS)
            is_interp = any(p.search(s) for p in INTERPRETATION_PATTERNS)
            is_question = s.strip().endswith("?")

            if is_explicit and not is_question:
                key = re.sub(r"\W+", "", s_low)[:55]
                if key not in seen_decisions:
                    seen_decisions.add(key)
                    decisions.append(
                        {
                            "description": s.strip(),
                            "classification": "explicit",
                            "status": "Needs Review",
                            "confidence": 0.84,
                            "transcript_reference": s.strip(),
                            "speaker": speaker,
                            "timestamp": ts,
                        }
                    )
            elif is_interp and not is_question and re.search(
                r"\b(go with|consider|using|use|try|switch|recommend|suggest|propose|option|launch|ship|move|postpone|delay|adopt|budget|deadline|release|pricing|scope|plan|feature|keep|open|drop|defer|include|waitlist|beta|pilot|rollout|migrate|next week|monday|friday|january|february|march|april|may|june|july|august|september|october|november|december|q[1-4])\b",
                s_low,
            ):
                key = re.sub(r"\W+", "", s_low)[:55]
                if key not in seen_decisions:
                    seen_decisions.add(key)
                    decisions.append(
                        {
                            "description": s.strip(),
                            "classification": "interpretation",
                            "interpretation_label": INTERPRETATION_LABEL,
                            "status": "Needs Review",
                            "confidence": 0.58,
                            "transcript_reference": s.strip(),
                            "speaker": speaker,
                            "timestamp": ts,
                            "notes": "Contains tentative language rather than an explicit confirmation.",
                        }
                    )

            # 2. Action Items
            extracted_task = None
            extracted_owner = OWNER_MISSING
            is_suggested_task = False

            # Explicit "Action item:" prefix
            m_ai = re.match(r"^(?:action item|todo|to-do|follow[- ]up)\s*:\s*(.+)$", s, re.I)
            if m_ai:
                extracted_task = m_ai.group(1).strip()
                m_own = re.match(r"^([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)\s+(?:will|to|should|needs? to)\s+(.+)$", extracted_task)
                if m_own:
                    matched = _match_known_speaker(m_own.group(1), participants)
                    if matched:
                        extracted_owner = matched
                        extracted_task = m_own.group(2).strip()
                else:
                    # Check trailing owner e.g. "(Owner: Alice)"
                    m_trail = re.search(r"\((?:owner\s*:\s*)?([A-Za-z ]+)\)", extracted_task, re.I)
                    if m_trail:
                        matched = _match_known_speaker(m_trail.group(1), participants)
                        if matched:
                            extracted_owner = matched

            # First-person commitment: "I will / I'll / Let me ..."
            if not extracted_task:
                m_fp = re.search(r"\b(?:i(?:'ll| will| can| am going to)|let me)\s+([a-z]+[^.!?;]*)", s, re.I)
                if m_fp and not is_question:
                    clause = m_fp.group(1).strip()
                    first_word = clause.split()[0].lower().rstrip(",.")
                    if first_word in TASK_VERBS:
                        extracted_task = clause[0].upper() + clause[1:]
                        # Never assign synthetic placeholder labels ("Speaker 1") from un-diarized audio as a real owner
                        is_synthetic_single = (
                            speaker in {"Unknown Speaker", "Speaker 1"} and participants == ["Speaker 1"]
                        )
                        extracted_owner = OWNER_MISSING if (speaker == "Unknown Speaker" or is_synthetic_single) else speaker

            # Third-person assignment: "Priya will ...", "David should ...", "Maya needs to ..."
            if not extracted_task:
                m_tp = re.search(
                    r"\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)\s+(?:will|needs? to|should|is going to|'ll)\s+([a-z]+[^.!?;]*)",
                    s,
                )
                if m_tp and not is_question:
                    cand_name = m_tp.group(1).strip()
                    clause = m_tp.group(2).strip()
                    first_word = clause.split()[0].lower().rstrip(",.")
                    if first_word in TASK_VERBS:
                        matched = _match_known_speaker(cand_name, participants)
                        if matched:
                            extracted_owner = matched
                            extracted_task = clause[0].upper() + clause[1:]
                        elif cand_name.lower() not in {"we", "they", "it"}:
                            extracted_task = clause[0].upper() + clause[1:]
                            extracted_owner = OWNER_MISSING

            # Unassigned team task: "Someone needs to ...", "We need to ...", "We should ..."
            if not extracted_task and not is_question:
                m_un = re.search(
                    r"\b(?:someone|somebody|we)\s+(?:needs? to|must|have to|should|ought to|will need to)\s+([a-z]+[^.!?;]*)",
                    s,
                    re.I,
                )
                if m_un:
                    clause = m_un.group(1).strip()
                    first_word = clause.split()[0].lower().rstrip(",.")
                    if first_word in TASK_VERBS and not is_explicit:
                        extracted_task = clause[0].upper() + clause[1:]
                        extracted_owner = OWNER_MISSING
                        if "should" in s_low or "ought" in s_low:
                            is_suggested_task = True

            # Direct request: "Alex, can you send ..." — treated strictly as a low-confidence
            # SUGGESTED task (never confirmed, filtered out of strict committed benchmarks)
            # and skips rhetorical/information questions.
            if not extracted_task and is_question and not POLITE_REQUEST_NOISE_RE.search(s):
                m_req = re.match(
                    r"^(?:([A-Z][a-z]+),\s*)?(?:can|could|would)\s+you\s+(?:please\s+)?([a-z]+[^?]*)\??$",
                    s,
                    re.I,
                )
                if m_req:
                    cand_owner_txt = m_req.group(1)
                    clause = m_req.group(2).strip()
                    first_word = clause.split()[0].lower().rstrip(",.")
                    # Only capture explicit directed requests (with a named person or strong action verb)
                    if cand_owner_txt and first_word in TASK_VERBS and first_word not in {"check", "verify", "confirm", "know", "tell", "clarify"}:
                        extracted_task = clause[0].upper() + clause[1:]
                        extracted_owner = _match_known_speaker(cand_owner_txt, participants) or OWNER_MISSING
                        is_suggested_task = True

            if extracted_task:
                # Extract deadline from original sentence BEFORE stripping deadline phrase from title
                dl_phrase = _extract_deadline_phrase(s)
                if dl_phrase:
                    deadline_fmt, _dl_iso = normalize_date_from_text(dl_phrase, meeting_date)
                else:
                    deadline_fmt = DEADLINE_MISSING

                # Clean trailing deadline/priority boilerplate from displayed task title
                task_clean = _clean_task_title(extracted_task)
                if len(task_clean) >= 8:
                    key = re.sub(r"\W+", "", task_clean.lower())[:48]
                    if key not in seen_actions:
                        seen_actions.add(key)
                        conf = 0.86 if (extracted_owner != OWNER_MISSING and not is_suggested_task) else (0.55 if is_suggested_task else 0.62)
                        action_items.append(
                            {
                                "description": task_clean,
                                "owner": extracted_owner,
                                "deadline": deadline_fmt,
                                "priority": _detect_priority(seg["text"]),
                                "is_ai_suggested": is_suggested_task,
                                "confidence": conf,
                                "transcript_reference": s.strip(),
                                "speaker": speaker,
                                "timestamp": ts,
                            }
                        )

            # 3. Unresolved Discussion Points
            point_type = None
            if PENDING_DECISION_RE.search(s):
                point_type = "Pending Decision"
            elif DISAGREEMENT_RE.search(s) and not is_explicit:
                point_type = "Disagreement"
            elif is_question and not HOUSEKEEPING_QUESTION_RE.search(s) and not re.match(r"^(?:sounds good|right|okay|makes sense|are we ready|can you hear me|any other questions|shall we start)\??$", s_low.strip()):
                # Check if next segment directly gives a short affirmative answer or leaves it open
                next_seg = segments[idx + 1] if idx + 1 < len(segments) else None
                if next_seg is None:
                    point_type = "Open Question"
                else:
                    next_low = next_seg["text"].lower()
                    if any(w in next_low for w in ["not sure", "don't know", "unsure", "tbd", "later", "revisit", "let's check", "need to check", "depends", "follow up", "still open", "can't say"]):
                        point_type = "Open Question"
                    elif len(s.split()) >= 6 and not any(w in next_low for w in ["yes,", "yes.", "yeah,", "agreed", "confirmed", "absolutely"]):
                        point_type = "Open Question"

            if point_type:
                key = re.sub(r"\W+", "", s_low)[:50]
                if key not in seen_unresolved:
                    seen_unresolved.add(key)
                    unresolved_points.append(
                        {
                            "description": s.strip(),
                            "point_type": point_type,
                            "transcript_reference": s.strip(),
                            "speaker": speaker,
                            "timestamp": ts,
                        }
                    )

    topics = _extract_topics(segments, max_topics=5)
    explicit_count = sum(1 for d in decisions if d["classification"] == "explicit")
    interp_count = sum(1 for d in decisions if d["classification"] == "interpretation")
    missing_owners = sum(1 for a in action_items if a["owner"] == OWNER_MISSING)
    missing_deadlines = sum(1 for a in action_items if a["deadline"] == DEADLINE_MISSING)

    if participants == ["Speaker 1"]:
        speaker_label = "single-speaker label (Speaker 1 — speaker diarization unavailable on local audio)"
    elif participants:
        speaker_label = f"{len(participants)} identified speaker(s) ({', '.join(participants[:6])}{'...' if len(participants) > 6 else ''})"
    else:
        speaker_label = "unlabeled speakers"
    topic_str = ", ".join(topics[:4])

    short_summary = (
        f"Analyzed '{title}' ({meeting_date}) with {speaker_label}. "
        f"Primary topics covered: {topic_str}. "
        f"Identified {explicit_count} explicit decision(s), {interp_count} suggested interpretation(s) needing confirmation, "
        f"{len(action_items)} action item(s), and {len(unresolved_points)} unresolved point(s)."
    )

    highlights = []
    for d in [x for x in decisions if x["classification"] == "explicit"][:3]:
        highlights.append(f"Decision: {d['description']}")
    for a in action_items[:3]:
        highlights.append(f"Action ({a['owner']}): {a['description']} — {a['deadline']}")
    for u in unresolved_points[:2]:
        highlights.append(f"Open ({u['point_type']}): {u['description']}")

    detailed_lines = [
        f"This meeting ({title}, held on {meeting_date}) spanned {parsed['word_count']} words across {len(segments)} transcript segment(s) with {speaker_label}.",
        f"Core discussion centered on {topic_str}.",
    ]
    if explicit_count:
        detailed_lines.append(
            f"The team explicitly articulated {explicit_count} decision(s), each linked directly to its supporting transcript statement."
        )
    if interp_count:
        detailed_lines.append(
            f"Additionally, {interp_count} tentative statement(s) were flagged as '{INTERPRETATION_LABEL}' and must be reviewed by a human before approval."
        )
    if action_items:
        detailed_lines.append(
            f"From the conversation, {len(action_items)} action item(s) were extracted"
            + (f" ({missing_owners} missing an explicit owner" if missing_owners else " (all with identified owners")
            + (f", {missing_deadlines} missing an explicit deadline)." if missing_deadlines else ", all with explicit deadlines).")
        )
    if unresolved_points:
        detailed_lines.append(
            f"There are {len(unresolved_points)} unresolved question(s), disagreement(s), or pending decision(s) that warrant follow-up."
        )

    return {
        "short_summary": short_summary,
        "detailed_summary": " ".join(detailed_lines),
        "topics": topics,
        "highlights": highlights,
        "decisions": decisions,
        "action_items": action_items,
        "unresolved_points": unresolved_points,
        "warnings": [],
    }


def _build_llm_prompt(title: str, meeting_date: str, segments: list[dict]) -> str:
    formatted_lines = []
    for s in segments:
        ts = f"[{s['timestamp']}] " if s.get("timestamp") else ""
        formatted_lines.append(f"({s['segment_id']}) {ts}{s['speaker']}: {s['text']}")
    transcript_block = "\n".join(formatted_lines)

    return f"""You are MinuteXAI, an ultra-accurate meeting analysis engine.
Analyze the transcript below for meeting "{title}" dated "{meeting_date}".

MANDATORY ACCURACY RULES:
1. NEVER invent a decision, task, owner, or deadline.
2. Distinguish explicit decisions ("classification": "explicit") from inferred/tentative ones ("classification": "interpretation").
3. If owner is missing or ambiguous, set "owner": "Owner not specified".
4. If deadline is missing or ambiguous, set "deadline": "Deadline not specified". Never guess a date.
5. Every decision, action item, and unresolved point MUST quote the exact supporting sentence from the transcript in "transcript_reference".
6. Output ONLY valid JSON matching the exact schema below.

JSON SCHEMA:
{{
  "short_summary": "2-3 sentence executive summary",
  "detailed_summary": "1 concise paragraph summarizing key discussions, outcomes, and open questions",
  "topics": ["Topic 1", "Topic 2"],
  "highlights": ["Highlight 1", "Highlight 2"],
  "decisions": [
    {{
      "description": "concise statement of decision",
      "classification": "explicit" or "interpretation",
      "confidence": 0.0 to 1.0,
      "transcript_reference": "exact quote from transcript",
      "speaker": "speaker name or null",
      "timestamp": "timestamp or null"
    }}
  ],
  "action_items": [
    {{
      "description": "clear task description",
      "owner": "person name or Owner not specified",
      "deadline": "YYYY-MM-DD or explicit phrase or Deadline not specified",
      "priority": "High" or "Medium" or "Low",
      "is_ai_suggested": true or false,
      "confidence": 0.0 to 1.0,
      "transcript_reference": "exact quote from transcript",
      "speaker": "speaker name or null",
      "timestamp": "timestamp or null"
    }}
  ],
  "unresolved_points": [
    {{
      "description": "open question, disagreement, or pending decision",
      "point_type": "Open Question" or "Disagreement" or "Pending Decision" or "Follow-up Needed",
      "transcript_reference": "exact quote from transcript",
      "speaker": "speaker name or null",
      "timestamp": "timestamp or null"
    }}
  ]
}}

TRANSCRIPT:
{transcript_block}
"""


def _extract_json_block(text: str) -> dict:
    text = text.strip()
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?\s*", "", text)
        text = re.sub(r"\s*```$", "", text)
    start = text.find("{")
    end = text.rfind("}")
    if start != -1 and end != -1 and end > start:
        return json.loads(text[start : end + 1])
    return json.loads(text)


def _format_openai_error(exc: Exception) -> str:
    """Return a clear, user-friendly error message without ever leaking API keys."""
    try:
        from openai import (
            APIConnectionError,
            APIStatusError,
            APITimeoutError,
            AuthenticationError,
            RateLimitError,
        )
    except Exception:
        return "OpenAI API request failed."

    if isinstance(exc, AuthenticationError):
        return "Invalid OpenAI API key (HTTP 401). Please check OPENAI_API_KEY in backend/.env."
    if isinstance(exc, RateLimitError):
        msg = str(exc).lower()
        if "insufficient_quota" in msg or "quota" in msg or "billing" in msg or "credit" in msg:
            return "OpenAI API quota/credits exhausted (HTTP 429). Please check billing or use offline NLP mode."
        return "OpenAI API rate limit reached (HTTP 429). Please retry shortly."
    if isinstance(exc, APITimeoutError):
        return "OpenAI API request timed out. Falling back to offline NLP analyzer."
    if isinstance(exc, APIConnectionError):
        return "Could not connect to OpenAI API. Check network connectivity."
    if isinstance(exc, APIStatusError):
        return f"OpenAI API returned HTTP {exc.status_code}."
    return f"OpenAI API error ({type(exc).__name__})."


def _call_openai(prompt: str) -> dict:
    from openai import OpenAI

    client = OpenAI(api_key=settings.openai_api_key, timeout=90.0)
    response = client.chat.completions.create(
        model=settings.openai_model,
        response_format={"type": "json_object"},
        temperature=0.1,
        messages=[
            {
                "role": "system",
                "content": (
                    "You are MinuteXAI. Return ONLY strictly grounded JSON meeting analysis reports. "
                    "Never invent speaker names, owners, deadlines, decisions, or tasks."
                ),
            },
            {"role": "user", "content": prompt},
        ],
    )
    content = response.choices[0].message.content or "{}"
    return _extract_json_block(content)


def _call_gemini(prompt: str) -> dict:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{settings.gemini_model}:generateContent"
    params = {"key": settings.gemini_api_key}
    body = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {
            "temperature": 0.1,
            "responseMimeType": "application/json",
        },
    }
    with httpx.Client(timeout=90.0) as client:
        resp = client.post(url, params=params, json=body)
        resp.raise_for_status()
        data = resp.json()
        content = data["candidates"][0]["content"]["parts"][0]["text"]
        return _extract_json_block(content)


def analyze_transcript(
    raw_text: str,
    title: str,
    meeting_date: str,
    provider: Optional[str] = "auto",
) -> dict:
    """
    Parse, analyze (LLM or rule-based NLP), and validate transcript output.
    Always returns honest metadata about which engine ran and any warnings.
    """
    parsed = parse_transcript(raw_text)
    if not parsed["segments"]:
        raise ValueError("Transcript appears empty or unreadable. Please provide valid meeting text.")

    warnings: list[str] = []
    chosen = (provider or "auto").lower()
    if chosen == "auto":
        active = settings.detect_active_llm()
    elif chosen == "openai":
        if settings.openai_api_key:
            active = "openai"
        else:
            warnings.append(
                "OpenAI provider was requested, but OPENAI_API_KEY is not configured. Fell back to local rule-based NLP analyzer."
            )
            active = "nlp_local"
    elif chosen == "gemini":
        if settings.gemini_api_key:
            active = "gemini"
        else:
            warnings.append(
                "Gemini provider was requested, but GEMINI_API_KEY is not configured. Fell back to local rule-based NLP analyzer."
            )
            active = "nlp_local"
    elif chosen in {"nlp", "nlp_local", "local"}:
        active = "nlp_local"
    else:
        active = settings.detect_active_llm()

    engine_used = active
    mode_label = "Rule-based NLP Engine (No LLM API Key)"

    raw_output: dict
    if active == "openai":
        try:
            raw_output = _call_openai(_build_llm_prompt(title, meeting_date, parsed["segments"]))
            mode_label = f"OpenAI LLM ({settings.openai_model}) + Rule Validation"
        except Exception as exc:
            friendly = _format_openai_error(exc)
            warnings.append(f"{friendly} Fell back to local rule-based NLP analyzer.")
            raw_output = run_local_nlp_analysis(parsed, title, meeting_date)
            engine_used = "nlp_local"
            mode_label = "Rule-based NLP Engine (OpenAI fallback)"
    elif active == "gemini":
        try:
            raw_output = _call_gemini(_build_llm_prompt(title, meeting_date, parsed["segments"]))
            mode_label = f"Google Gemini ({settings.gemini_model}) + Rule Validation"
        except Exception as exc:
            warnings.append(
                f"Gemini API call failed ({exc}). Fell back to local rule-based NLP analyzer."
            )
            raw_output = run_local_nlp_analysis(parsed, title, meeting_date)
            engine_used = "nlp_local"
            mode_label = "Rule-based NLP Engine (LLM fallback)"
    else:
        raw_output = run_local_nlp_analysis(parsed, title, meeting_date)
        engine_used = "nlp_local"
        mode_label = "Rule-based NLP Engine (Offline / No API Key)"

    raw_output["warnings"] = list(raw_output.get("warnings") or []) + warnings
    validated = validate_and_ground_analysis(
        raw_result=raw_output,
        segments=parsed["segments"],
        participants=parsed["participants"],
        meeting_date=meeting_date,
    )

    return {
        "parsed": parsed,
        "analysis": validated,
        "analysis_engine": engine_used,
        "analysis_mode_label": mode_label,
    }
