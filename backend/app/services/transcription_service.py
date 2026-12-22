from __future__ import annotations

from pathlib import Path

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
        try:
            return _transcribe_openai_api(file_path, original_filename)
        except TranscriptionUnavailableError:
            # Automatically fall back to local Whisper if installed
            if status.get("local_faster_whisper"):
                return _transcribe_faster_whisper(file_path)
            if status.get("local_openai_whisper"):
                return _transcribe_openai_local(file_path)
            raise
    if backend == "faster_whisper":
        return _transcribe_faster_whisper(file_path)
    if backend == "openai_whisper_local":
        return _transcribe_openai_local(file_path)

    raise TranscriptionUnavailableError(
        f"Configured Whisper backend '{backend}' is unavailable.", details=status
    )


def _transcribe_openai_api(file_path: Path, original_filename: str) -> dict:
    try:
        from openai import (
            APIConnectionError,
            APIStatusError,
            APITimeoutError,
            AuthenticationError,
            OpenAI,
            RateLimitError,
        )
    except Exception as exc:
        raise TranscriptionUnavailableError(
            f"OpenAI Python SDK is not installed: {exc}"
        ) from exc

    client = OpenAI(api_key=settings.openai_api_key, timeout=180.0)
    try:
        with open(file_path, "rb") as fh:
            payload_obj = client.audio.transcriptions.create(
                model=settings.whisper_api_model,
                file=(original_filename, fh),
                response_format="verbose_json",
                timestamp_granularities=["segment"],
            )
    except AuthenticationError as exc:
        raise TranscriptionUnavailableError(
            "OpenAI Whisper API authentication failed (HTTP 401). Verify OPENAI_API_KEY in backend/.env."
        ) from exc
    except RateLimitError as exc:
        msg = str(exc).lower()
        if "insufficient_quota" in msg or "quota" in msg or "billing" in msg or "credit" in msg:
            raise TranscriptionUnavailableError(
                "OpenAI Whisper API quota/credits exhausted (HTTP 429). Check billing or use local Whisper."
            ) from exc
        raise TranscriptionUnavailableError(
            "OpenAI Whisper API rate limit reached (HTTP 429). Retry shortly."
        ) from exc
    except APITimeoutError as exc:
        raise TranscriptionUnavailableError(
            "OpenAI Whisper API timed out while transcribing this recording. Try a shorter clip or retry shortly."
        ) from exc
    except APIConnectionError as exc:
        raise TranscriptionUnavailableError(
            "Failed to reach OpenAI Whisper API. Check network connectivity."
        ) from exc
    except APIStatusError as exc:
        raise TranscriptionUnavailableError(
            f"OpenAI Whisper API returned HTTP {exc.status_code}."
        ) from exc
    except Exception as exc:
        raise TranscriptionUnavailableError(
            f"OpenAI Whisper transcription failed ({type(exc).__name__})."
        ) from exc

    payload = payload_obj.model_dump() if hasattr(payload_obj, "model_dump") else dict(payload_obj)
    raw_segments = payload.get("segments") or []
    lines: list[str] = []
    for seg in raw_segments:
        start = seg.get("start", 0.0) if isinstance(seg, dict) else getattr(seg, "start", 0.0)
        text = seg.get("text", "") if isinstance(seg, dict) else getattr(seg, "text", "")
        speaker = seg.get("speaker", 1) if isinstance(seg, dict) else getattr(seg, "speaker", 1)
        ts = format_timestamp(float(start or 0.0))
        txt = (text or "").strip()
        if txt:
            lines.append(f"[{ts}] Speaker {speaker}: {txt}")

    transcript_text = "\n".join(lines) if lines else (payload.get("text") or "").strip()
    if not transcript_text:
        raise TranscriptionUnavailableError("Whisper returned an empty transcript for this audio file.")

    return {
        "transcript_text": transcript_text,
        "transcription_engine": "openai_whisper_api",
    }


_FASTER_WHISPER_CACHE: dict[str, object] = {}


def _decode_audio_with_ffmpeg(file_path: Path):
    """
    Decode audio/video to 16 kHz mono float32 PCM via ffmpeg.
    Bypasses PyAV version mismatches (e.g. 'metadata_errors' on Python 3.14).
    """
    import shutil
    import subprocess
    import numpy as np

    ffmpeg_bin = shutil.which("ffmpeg") or "/opt/homebrew/bin/ffmpeg"
    if not Path(ffmpeg_bin).exists():
        raise TranscriptionUnavailableError(
            "ffmpeg binary not found. Install ffmpeg (e.g. brew install ffmpeg) for local Whisper."
        )
    cmd = [
        ffmpeg_bin,
        "-nostdin",
        "-threads", "0",
        "-i", str(file_path),
        "-f", "s16le",
        "-ac", "1",
        "-acodec", "pcm_s16le",
        "-ar", "16000",
        "-",
    ]
    proc = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if proc.returncode != 0 or not proc.stdout:
        raise TranscriptionUnavailableError(
            f"ffmpeg failed to decode audio: {proc.stderr.decode(errors='replace')[-280:]}"
        )
    return np.frombuffer(proc.stdout, np.int16).astype(np.float32) / 32768.0


def _transcribe_faster_whisper(file_path: Path) -> dict:
    try:
        from faster_whisper import WhisperModel
    except Exception as exc:
        raise TranscriptionUnavailableError(
            f"faster-whisper could not be loaded: {exc}"
        ) from exc

    try:
        model_name = settings.whisper_model
        model = _FASTER_WHISPER_CACHE.get(model_name)
        if model is None:
            model = WhisperModel(model_name, device="cpu", compute_type="int8")
            _FASTER_WHISPER_CACHE[model_name] = model
        audio_pcm = _decode_audio_with_ffmpeg(file_path)
        seg_iter, _info = model.transcribe(
            audio_pcm,
            vad_filter=True,
            beam_size=1,
        )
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
            "transcription_engine": f"faster_whisper:{model_name}",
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
