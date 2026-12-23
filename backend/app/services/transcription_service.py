from __future__ import annotations

import logging
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

from app.config import settings
from app.services.transcript_parser import format_timestamp

logger = logging.getLogger(__name__)

# OpenAI Whisper API enforces a strict 25 MB upload cap; stay safely below it.
_OPENAI_MAX_AUDIO_BYTES = 24 * 1024 * 1024
_OPENAI_CHUNK_SECONDS = 1800  # 30 minutes per chunk if normalized MP3 > 24 MB

_EXPLICIT_AUDIO_MIME: dict[str, str] = {
    ".mp3": "audio/mpeg",
    ".wav": "audio/wav",
    ".m4a": "audio/mp4",
    ".mp4": "video/mp4",
}

_SECRET_TOKEN_RE = re.compile(r"sk-[A-Za-z0-9_-]{12,}")


class TranscriptionUnavailableError(RuntimeError):
    """Raised honestly when no real speech-to-text backend is available."""

    def __init__(self, message: str, details: dict | None = None) -> None:
        super().__init__(message)
        self.details = details or {}


def _scrub_secrets(text: str) -> str:
    return _SECRET_TOKEN_RE.sub("[REDACTED_KEY]", text or "")


def _extract_openai_error_message(exc: Exception) -> str:
    """Safely extract OpenAI's HTTP error message without exposing secrets."""
    raw_msg = ""
    body = getattr(exc, "body", None)
    if isinstance(body, dict):
        err = body.get("error") if isinstance(body.get("error"), dict) else body
        parts = []
        if err.get("message"):
            parts.append(str(err["message"]))
        if err.get("code"):
            parts.append(f"code={err['code']}")
        elif err.get("type"):
            parts.append(f"type={err['type']}")
        raw_msg = " — ".join(parts)
    if not raw_msg:
        resp = getattr(exc, "response", None)
        if resp is not None:
            try:
                data = resp.json()
                if isinstance(data, dict):
                    err = data.get("error") if isinstance(data.get("error"), dict) else data
                    raw_msg = str(err.get("message") or "")
            except Exception:
                try:
                    raw_msg = (resp.text or "")[:300]
                except Exception:
                    raw_msg = ""
    if not raw_msg:
        raw_msg = str(exc)[:300]
    return _scrub_secrets(raw_msg.strip())


def _find_ffmpeg() -> str | None:
    found = shutil.which("ffmpeg")
    if found:
        return found
    for candidate in ("/opt/homebrew/bin/ffmpeg", "/usr/bin/ffmpeg"):
        if Path(candidate).exists():
            return candidate
    return None


def _guess_audio_mime(filename: str) -> str:
    ext = Path(filename).suffix.lower()
    return _EXPLICIT_AUDIO_MIME.get(ext, "audio/mpeg")


def _probe_duration_seconds(ffmpeg_bin: str, media_path: Path) -> float:
    """Best-effort media duration via ffprobe or ffmpeg stderr."""
    ffprobe_bin = shutil.which("ffprobe")
    if ffprobe_bin:
        try:
            proc = subprocess.run(
                [
                    ffprobe_bin,
                    "-v",
                    "error",
                    "-show_entries",
                    "format=duration",
                    "-of",
                    "default=noprint_wrappers=1:nokey=1",
                    str(media_path),
                ],
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                timeout=30,
            )
            if proc.returncode == 0:
                val = proc.stdout.decode(errors="replace").strip()
                if val:
                    return max(0.0, float(val))
        except Exception:
            pass
    return 0.0


def _normalize_audio_for_openai(file_path: Path, out_dir: Path) -> list[tuple[Path, str, str, float]]:
    """
    Normalize any uploaded MP3/WAV/M4A/MP4 into 16 kHz mono 48 kbps MP3 via ffmpeg.
    Eliminates OpenAI HTTP 400 errors caused by:
      - unsupported/weird container codecs (WhatsApp Opus/HE-AAC, voice memos, etc.)
      - video tracks in MP4 uploads
      - mismatched/invalid MIME types (e.g. Python's 'audio/mp4a-latm' for .m4a)
      - files between 25 MB and 50 MB exceeding OpenAI's 25 MB limit
    Returns list of (path, upload_filename, mime_type, offset_seconds).
    """
    ffmpeg_bin = _find_ffmpeg()
    if not ffmpeg_bin:
        ext = file_path.suffix.lower() or ".mp3"
        return [(file_path, f"recording{ext}", _guess_audio_mime(file_path.name), 0.0)]

    normalized = out_dir / "normalized.mp3"
    cmd = [
        ffmpeg_bin,
        "-nostdin",
        "-y",
        "-i",
        str(file_path),
        "-vn",
        "-ac",
        "1",
        "-ar",
        "16000",
        "-c:a",
        "libmp3lame",
        "-b:a",
        "48k",
        str(normalized),
    ]
    proc = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=300)
    if proc.returncode != 0 or not normalized.exists() or normalized.stat().st_size == 0:
        err_tail = _scrub_secrets(proc.stderr.decode(errors="replace")[-320:].strip())
        logger.warning("ffmpeg normalization failed for %s: %s", file_path.name, err_tail)
        raise TranscriptionUnavailableError(
            f"Could not decode the uploaded audio/video recording ({err_tail or 'invalid media stream'})."
        )

    if normalized.stat().st_size <= _OPENAI_MAX_AUDIO_BYTES:
        return [(normalized, "recording.mp3", "audio/mpeg", 0.0)]

    # Split very long recordings (>24 MB even at 48 kbps mono MP3) into chunks
    chunk_pattern = str(out_dir / "chunk_%03d.mp3")
    split_cmd = [
        ffmpeg_bin,
        "-nostdin",
        "-y",
        "-i",
        str(normalized),
        "-f",
        "segment",
        "-segment_time",
        str(_OPENAI_CHUNK_SECONDS),
        "-c",
        "copy",
        chunk_pattern,
    ]
    split_proc = subprocess.run(split_cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=180)
    chunks = sorted(out_dir.glob("chunk_*.mp3"))
    if split_proc.returncode != 0 or not chunks:
        raise TranscriptionUnavailableError(
            "Audio recording exceeds OpenAI Whisper's 25 MB limit and could not be split into chunks."
        )

    result: list[tuple[Path, str, str, float]] = []
    offset = 0.0
    for idx, ch in enumerate(chunks):
        result.append((ch, f"recording_part_{idx + 1}.mp3", "audio/mpeg", offset))
        dur = _probe_duration_seconds(ffmpeg_bin, ch)
        offset += dur if dur > 0 else float(_OPENAI_CHUNK_SECONDS)
    return result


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
        except TranscriptionUnavailableError as cloud_exc:
            # Automatically fall back to local Whisper whenever installed
            if status.get("local_faster_whisper"):
                logger.warning(
                    "OpenAI Whisper API failed (%s); falling back to local faster-whisper.",
                    _scrub_secrets(str(cloud_exc)),
                )
                return _transcribe_faster_whisper(file_path)
            if status.get("local_openai_whisper"):
                logger.warning(
                    "OpenAI Whisper API failed (%s); falling back to local openai-whisper.",
                    _scrub_secrets(str(cloud_exc)),
                )
                return _transcribe_openai_local(file_path)
            raise
    if backend == "faster_whisper":
        return _transcribe_faster_whisper(file_path)
    if backend == "openai_whisper_local":
        return _transcribe_openai_local(file_path)

    raise TranscriptionUnavailableError(
        f"Configured Whisper backend '{backend}' is unavailable.", details=status
    )


def _call_openai_transcription(
    client,
    chunk_path: Path,
    upload_name: str,
    mime_type: str,
    model_name: str,
):
    """Call OpenAI audio.transcriptions.create with model-safe parameters."""
    supports_verbose = model_name.lower().startswith("whisper")
    kwargs: dict = {"model": model_name}
    if supports_verbose:
        kwargs["response_format"] = "verbose_json"
        kwargs["timestamp_granularities"] = ["segment"]
    else:
        kwargs["response_format"] = "json"

    from openai import APIStatusError

    try:
        with open(chunk_path, "rb") as fh:
            return client.audio.transcriptions.create(
                file=(upload_name, fh, mime_type),
                **kwargs,
            )
    except APIStatusError as exc:
        err_msg = _extract_openai_error_message(exc)
        low = err_msg.lower()
        # Retry once with plain json if model rejected verbose_json / timestamp_granularities
        if (
            exc.status_code == 400
            and supports_verbose
            and any(k in low for k in ("verbose_json", "timestamp_granularities", "response_format"))
        ):
            logger.warning(
                "OpenAI Whisper rejected verbose_json for model=%s (%s); retrying with response_format=json.",
                model_name,
                err_msg,
            )
            with open(chunk_path, "rb") as fh:
                return client.audio.transcriptions.create(
                    file=(upload_name, fh, mime_type),
                    model=model_name,
                    response_format="json",
                )
        raise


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

    model_name = settings.whisper_api_model or "whisper-1"
    client = OpenAI(api_key=settings.openai_api_key, timeout=180.0)
    lines: list[str] = []
    fallback_texts: list[str] = []

    with tempfile.TemporaryDirectory(prefix="minutex_audio_") as tmp_dir:
        chunks = _normalize_audio_for_openai(file_path, Path(tmp_dir))

        for chunk_path, upload_name, mime_type, offset_sec in chunks:
            size_bytes = chunk_path.stat().st_size
            if size_bytes > 25 * 1024 * 1024:
                raise TranscriptionUnavailableError(
                    "Normalized audio chunk still exceeds OpenAI Whisper's 25 MB limit."
                )
            try:
                payload_obj = _call_openai_transcription(
                    client=client,
                    chunk_path=chunk_path,
                    upload_name=upload_name,
                    mime_type=mime_type,
                    model_name=model_name,
                )
            except AuthenticationError as exc:
                err_msg = _extract_openai_error_message(exc)
                logger.warning("OpenAI Whisper HTTP 401 (model=%s): %s", model_name, err_msg)
                raise TranscriptionUnavailableError(
                    "OpenAI Whisper API authentication failed (HTTP 401). Verify OPENAI_API_KEY in server environment."
                ) from exc
            except RateLimitError as exc:
                err_msg = _extract_openai_error_message(exc)
                logger.warning("OpenAI Whisper HTTP 429 (model=%s): %s", model_name, err_msg)
                low = err_msg.lower()
                if any(k in low for k in ("insufficient_quota", "quota", "billing", "credit")):
                    raise TranscriptionUnavailableError(
                        "OpenAI Whisper API quota/credits exhausted (HTTP 429). Check billing or use local Whisper."
                    ) from exc
                raise TranscriptionUnavailableError(
                    "OpenAI Whisper API rate limit reached (HTTP 429). Retry shortly."
                ) from exc
            except APITimeoutError as exc:
                logger.warning("OpenAI Whisper timeout (model=%s, bytes=%d)", model_name, size_bytes)
                raise TranscriptionUnavailableError(
                    "OpenAI Whisper API timed out while transcribing this recording. Try a shorter clip or retry shortly."
                ) from exc
            except APIConnectionError as exc:
                logger.warning("OpenAI Whisper connection error (model=%s): %s", model_name, _scrub_secrets(str(exc)[:200]))
                raise TranscriptionUnavailableError(
                    "Failed to reach OpenAI Whisper API. Check network connectivity."
                ) from exc
            except APIStatusError as exc:
                err_msg = _extract_openai_error_message(exc)
                logger.warning(
                    "OpenAI Whisper HTTP %s (model=%s, file=%s, mime=%s, bytes=%d): %s",
                    exc.status_code,
                    model_name,
                    upload_name,
                    mime_type,
                    size_bytes,
                    err_msg,
                )
                detail_suffix = f": {err_msg}" if err_msg else "."
                raise TranscriptionUnavailableError(
                    f"OpenAI Whisper API returned HTTP {exc.status_code}{detail_suffix}",
                    details={"status_code": exc.status_code, "model": model_name, "mime_type": mime_type},
                ) from exc
            except Exception as exc:
                err_msg = _scrub_secrets(str(exc)[:200])
                logger.warning("OpenAI Whisper unexpected error (%s): %s", type(exc).__name__, err_msg)
                raise TranscriptionUnavailableError(
                    f"OpenAI Whisper transcription failed ({type(exc).__name__})."
                ) from exc

            payload = payload_obj.model_dump() if hasattr(payload_obj, "model_dump") else dict(payload_obj)
            raw_segments = payload.get("segments") or []
            chunk_had_segments = False
            for seg in raw_segments:
                start = seg.get("start", 0.0) if isinstance(seg, dict) else getattr(seg, "start", 0.0)
                text = seg.get("text", "") if isinstance(seg, dict) else getattr(seg, "text", "")
                speaker = seg.get("speaker", 1) if isinstance(seg, dict) else getattr(seg, "speaker", 1)
                ts = format_timestamp(float(start or 0.0) + offset_sec)
                txt = (text or "").strip()
                if txt:
                    lines.append(f"[{ts}] Speaker {speaker}: {txt}")
                    chunk_had_segments = True
            if not chunk_had_segments:
                plain = (payload.get("text") or "").strip()
                if plain:
                    fallback_texts.append(f"[{format_timestamp(offset_sec)}] Speaker 1: {plain}" if offset_sec > 0 else plain)

    transcript_text = "\n".join(lines + fallback_texts).strip()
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
    import numpy as np

    ffmpeg_bin = _find_ffmpeg()
    if not ffmpeg_bin:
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
            f"ffmpeg failed to decode audio: {_scrub_secrets(proc.stderr.decode(errors='replace')[-280:])}"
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
