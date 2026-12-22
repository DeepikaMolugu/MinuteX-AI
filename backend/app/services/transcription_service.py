from __future__ import annotations

from pathlib import Path

import httpx

from app.config import settings
from app.services.transcript_parser import format_timestamp


class TranscriptionUnavailableError(RuntimeError):
    """Raised honestly when no real speech-to-text backend is available."""

    def __init__(self, message: str, details: dict | None = None) -> None:
        super().__init__(message)
        self.details = details or {}


def transcribe_audio_file(file_path: Path, original_filename: str) -> dict:
    """
    Transcribe MP3/WAV/M4A/MP4 using OpenAI Whisper API or local Whisper.
    Never fabricates fake transcripts.
    """
    status = settings.detect_whisper_status()
    backend = status.get("backend")

    if not backend:
        raise TranscriptionUnavailableError(
            "Speech-to-text (Whisper) is not currently configured on this server. "
            "Set OPENAI_API_KEY in backend/.env to use OpenAI Whisper API, or install "
            "faster-whisper / openai-whisper with ffmpeg locally. You can also upload "
            "a transcript file, paste text, or run the built-in Demo Mode with a sample transcript.",
            details=status,
        )

    if backend == "openai_whisper_api":
        return _transcribe_openai_api(file_path, original_filename)
    if backend == "faster_whisper":
        return _transcribe_faster_whisper(file_path)
    if backend == "openai_whisper_local":
        return _transcribe_openai_local(file_path)

    raise TranscriptionUnavailableError(
        f"Configured Whisper backend '{backend}' is unavailable.", details=status
    )


def _transcribe_openai_api(file_path: Path, original_filename: str) -> dict:
    url = "https://api.openai.com/v1/audio/transcriptions"
    headers = {"Authorization": f"Bearer {settings.openai_api_key}"}

    with open(file_path, "rb") as fh:
        files = {"file": (original_filename, fh, "application/octet-stream")}
        data = {
            "model": "whisper-1",
            "response_format": "verbose_json",
            "timestamp_granularities[]": "segment",
        }
        try:
            with httpx.Client(timeout=180.0) as client:
                resp = client.post(url, headers=headers, files=files, data=data)
        except httpx.HTTPError as exc:
            raise TranscriptionUnavailableError(
                f"Failed to reach OpenAI Whisper API: {exc}"
            ) from exc

    if resp.status_code != 200:
        raise TranscriptionUnavailableError(
            f"OpenAI Whisper API returned HTTP {resp.status_code}: {resp.text[:300]}"
        )

    payload = resp.json()
    raw_segments = payload.get("segments") or []
    lines: list[str] = []
    for idx, seg in enumerate(raw_segments, start=1):
        ts = format_timestamp(float(seg.get("start", 0.0)))
        txt = (seg.get("text") or "").strip()
        if txt:
            lines.append(f"[{ts}] Speaker {seg.get('speaker', 1)}: {txt}")

    transcript_text = "\n".join(lines) if lines else (payload.get("text") or "").strip()
    if not transcript_text:
        raise TranscriptionUnavailableError("Whisper returned an empty transcript for this audio file.")

    return {
        "transcript_text": transcript_text,
        "transcription_engine": "openai_whisper_api",
    }


def _transcribe_faster_whisper(file_path: Path) -> dict:
    try:
        from faster_whisper import WhisperModel
    except Exception as exc:
        raise TranscriptionUnavailableError(
            f"faster-whisper could not be loaded: {exc}"
        ) from exc

    try:
        model = WhisperModel(settings.whisper_model, device="cpu", compute_type="int8")
        seg_iter, _info = model.transcribe(str(file_path), vad_filter=True)
        lines = []
        for seg in seg_iter:
            ts = format_timestamp(float(seg.start))
            txt = (seg.text or "").strip()
            if txt:
                lines.append(f"[{ts}] Speaker 1: {txt}")
        if not lines:
            raise TranscriptionUnavailableError("No speech detected in the uploaded recording.")
        return {
            "transcript_text": "\n".join(lines),
            "transcription_engine": f"faster_whisper:{settings.whisper_model}",
        }
    except TranscriptionUnavailableError:
        raise
    except Exception as exc:
        raise TranscriptionUnavailableError(
            f"Local Whisper transcription failed (ensure ffmpeg is installed): {exc}"
        ) from exc


def _transcribe_openai_local(file_path: Path) -> dict:
    try:
        import whisper
    except Exception as exc:
        raise TranscriptionUnavailableError(
            f"openai-whisper could not be loaded: {exc}"
        ) from exc

    try:
        model = whisper.load_model(settings.whisper_model)
        result = model.transcribe(str(file_path))
        lines = []
        for seg in result.get("segments", []):
            ts = format_timestamp(float(seg.get("start", 0.0)))
            txt = (seg.get("text") or "").strip()
            if txt:
                lines.append(f"[{ts}] Speaker 1: {txt}")
        transcript_text = "\n".join(lines) if lines else (result.get("text") or "").strip()
        if not transcript_text:
            raise TranscriptionUnavailableError("No speech detected in the uploaded recording.")
        return {
            "transcript_text": transcript_text,
            "transcription_engine": f"openai_whisper:{settings.whisper_model}",
        }
    except TranscriptionUnavailableError:
        raise
    except Exception as exc:
        raise TranscriptionUnavailableError(
            f"Local openai-whisper transcription failed (ensure ffmpeg is installed): {exc}"
        ) from exc
