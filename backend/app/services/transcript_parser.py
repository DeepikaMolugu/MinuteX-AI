from __future__ import annotations

import io
import re
from pathlib import Path
from typing import Optional

from docx import Document
from pypdf import PdfReader

# Patterns for timestamp + speaker labels in meeting transcripts
# Examples handled:
#   [00:01:23] Alice Johnson: Let's finalize the roadmap.
#   00:02:15 - Bob: I will send the deck.
#   Alice (00:05): Sounds good.
#   **Sarah Chen**: We decided to launch Monday.
#   SPEAKER_1: Can we double check pricing?
#   [01:12] Let's move on.
TIMESTAMP_RE = r"(?:\d{1,2}:)?\d{1,2}:\d{2}(?:[.,]\d{1,3})?"

PATTERN_TS_SPEAKER = re.compile(
    rf"^[\[\(]?(?P<ts>{TIMESTAMP_RE})[\]\)]?\s*(?:[-–—|]\s*)?(?P<speaker>[A-Za-z][A-Za-z0-9._'\- ]{{0,40}}?)\s*:\s*(?P<text>.+)$"
)
PATTERN_SPEAKER_TS = re.compile(
    rf"^(?:\*\*)?(?P<speaker>[A-Za-z][A-Za-z0-9._'\- ]{{0,40}}?)(?:\*\*)?\s*[\[\(](?P<ts>{TIMESTAMP_RE})[\]\)]\s*[:\-–—]?\s*(?P<text>.+)$"
)
PATTERN_SPEAKER_ONLY = re.compile(
    r"^(?:\*\*)?(?P<speaker>[A-Za-z][A-Za-z0-9._'\- ]{0,40}?)(?:\*\*)?\s*:\s*(?P<text>.+)$"
)
PATTERN_TS_ONLY = re.compile(
    rf"^[\[\(]?(?P<ts>{TIMESTAMP_RE})[\]\)]?(?:\s*-->\s*{TIMESTAMP_RE})?\s*(?P<text>.*)$"
)

NON_SPEAKER_PREFIXES = {
    "note",
    "agenda",
    "meeting",
    "date",
    "title",
    "subject",
    "topic",
    "summary",
    "attendees",
    "participants",
    "action item",
    "decision",
    "deadline",
    "http",
    "https",
    "webvtt",
}


def _clean_speaker(name: str) -> Optional[str]:
    cleaned = re.sub(r"\s+", " ", name.replace("*", "")).strip(" -–—[]()")
    if not cleaned or len(cleaned) > 42:
        return None
    if cleaned.lower() in NON_SPEAKER_PREFIXES:
        return None
    # Reject strings that look like full sentences (> 4 words)
    if len(cleaned.split()) > 4:
        return None
    # Reject timestamps misparsed as speaker
    if re.match(r"^\d", cleaned):
        return None
    return cleaned


def extract_text_from_file(filename: str, content: bytes) -> str:
    ext = Path(filename).suffix.lower()
    if ext == ".txt" or ext == ".vtt" or ext == ".srt" or ext == ".md":
        try:
            return content.decode("utf-8")
        except UnicodeDecodeError:
            return content.decode("latin-1", errors="replace")
    if ext == ".pdf":
        reader = PdfReader(io.BytesIO(content))
        pages = []
        for page in reader.pages:
            txt = page.extract_text() or ""
            if txt.strip():
                pages.append(txt.strip())
        return "\n".join(pages)
    if ext == ".docx":
        doc = Document(io.BytesIO(content))
        paragraphs = [p.text.strip() for p in doc.paragraphs if p.text.strip()]
        return "\n".join(paragraphs)
    raise ValueError(
        f"Unsupported transcript file type: {ext}. Allowed: .txt, .pdf, .docx, .srt, .vtt, .md"
    )


def parse_transcript(raw_text: str) -> dict:
    """Parse transcript into speaker/timestamp-preserving segments."""
    text = raw_text.replace("\r\n", "\n").replace("\r", "\n").strip()
    lines = [ln.strip() for ln in text.split("\n")]

    segments: list[dict] = []
    pending_ts: Optional[str] = None
    last_speaker = "Unknown Speaker"
    speakers_seen: list[str] = []

    def add_segment(speaker: str, ts: Optional[str], body: str) -> None:
        nonlocal last_speaker
        clean_body = re.sub(r"\s+", " ", body).strip()
        if not clean_body:
            return
        if speaker and speaker != "Unknown Speaker":
            last_speaker = speaker
            if speaker not in speakers_seen:
                speakers_seen.append(speaker)
        idx = len(segments) + 1
        segments.append(
            {
                "segment_id": f"seg-{idx:03d}",
                "index": idx,
                "speaker": speaker or "Unknown Speaker",
                "timestamp": ts,
                "text": clean_body,
            }
        )

    for line in lines:
        if not line:
            continue
        if line.upper() == "WEBVTT" or re.match(r"^\d+$", line):
            continue
        # Handle SRT/VTT cue timestamp lines
        if "-->" in line:
            m_cue = re.match(rf"^({TIMESTAMP_RE})\s*-->\s*{TIMESTAMP_RE}", line)
            if m_cue:
                pending_ts = m_cue.group(1)
                continue

        m = PATTERN_TS_SPEAKER.match(line)
        if m:
            sp = _clean_speaker(m.group("speaker"))
            if sp:
                add_segment(sp, m.group("ts"), m.group("text"))
                pending_ts = None
                continue

        m = PATTERN_SPEAKER_TS.match(line)
        if m:
            sp = _clean_speaker(m.group("speaker"))
            if sp:
                add_segment(sp, m.group("ts"), m.group("text"))
                pending_ts = None
                continue

        m = PATTERN_SPEAKER_ONLY.match(line)
        if m:
            sp = _clean_speaker(m.group("speaker"))
            if sp:
                add_segment(sp, pending_ts, m.group("text"))
                pending_ts = None
                continue

        m = PATTERN_TS_ONLY.match(line)
        if m and m.group("text").strip():
            add_segment(last_speaker, m.group("ts"), m.group("text"))
            pending_ts = None
            continue

        # Fallback: split long unstructured paragraph into sentences
        if segments and pending_ts is None and len(segments[-1]["text"]) < 420 and len(line) < 220 and not line.endswith(":"):
            segments[-1]["text"] = f"{segments[-1]['text']} {line}".strip()
        else:
            if len(line) > 280:
                sentences = re.split(r"(?<=[.!?])\s+", line)
                for s in sentences:
                    add_segment("Unknown Speaker", pending_ts, s)
                    pending_ts = None
            else:
                add_segment("Unknown Speaker", pending_ts, line)
                pending_ts = None

    has_timestamps = any(bool(s["timestamp"]) for s in segments)
    word_count = len(re.findall(r"\b\w+\b", text))

    return {
        "raw_text": text,
        "segments": segments,
        "participants": speakers_seen,
        "speaker_count": len(speakers_seen),
        "has_timestamps": has_timestamps,
        "word_count": word_count,
    }


def format_timestamp(seconds: float) -> str:
    total = max(0, int(round(seconds)))
    hrs = total // 3600
    mins = (total % 3600) // 60
    secs = total % 60
    if hrs > 0:
        return f"{hrs:02d}:{mins:02d}:{secs:02d}"
    return f"{mins:02d}:{secs:02d}"
