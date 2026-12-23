from __future__ import annotations

import json
import subprocess
import tempfile
from pathlib import Path
from unittest.mock import patch

import httpx
from openai import OpenAI

from app.config import settings
from app.services import transcription_service as ts


def _make_fake_mp3_bytes(out_dir: Path, name: str = "input.wav") -> Path:
    """Create a real 1-second silent WAV via ffmpeg."""
    ffmpeg = ts._find_ffmpeg()
    assert ffmpeg, "ffmpeg is required for audio normalization tests"
    p = out_dir / name
    subprocess.run(
        [
            ffmpeg,
            "-y",
            "-f",
            "lavfi",
            "-i",
            "anullsrc=r=44100:cl=stereo",
            "-t",
            "1",
            str(p),
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        check=True,
    )
    return p


def test_normalize_wav_m4a_mp4_to_mp3():
    ffmpeg = ts._find_ffmpeg()
    assert ffmpeg, "ffmpeg must be installed"
    with tempfile.TemporaryDirectory() as td:
        tmp = Path(td)
        wav = _make_fake_mp3_bytes(tmp, "sample.wav")
        m4a = tmp / "sample.m4a"
        mp4 = tmp / "sample.mp4"
        subprocess.run(
            [ffmpeg, "-y", "-i", str(wav), "-c:a", "aac", "-b:a", "48k", str(m4a)],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            check=True,
        )
        subprocess.run(
            [
                ffmpeg,
                "-y",
                "-f",
                "lavfi",
                "-i",
                "color=c=black:s=160x120:r=5",
                "-i",
                str(wav),
                "-shortest",
                "-c:v",
                "libx264",
                "-pix_fmt",
                "yuv420p",
                "-c:a",
                "aac",
                str(mp4),
            ],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            check=True,
        )

        for src in (wav, m4a, mp4):
            out_dir = tmp / f"out_{src.suffix.lstrip('.')}"
            out_dir.mkdir()
            chunks = ts._normalize_audio_for_openai(src, out_dir)
            assert len(chunks) == 1
            path, upload_name, mime_type, offset = chunks[0]
            assert path.exists() and path.stat().st_size > 0
            assert upload_name == "recording.mp3"
            assert mime_type == "audio/mpeg"
            assert offset == 0.0


def test_explicit_audio_mime_never_returns_mp4a_latm():
    assert ts._guess_audio_mime("voice.m4a") == "audio/mp4"
    assert ts._guess_audio_mime("voice.M4A") == "audio/mp4"
    assert ts._guess_audio_mime("call.wav") == "audio/wav"
    assert ts._guess_audio_mime("clip.mp3") == "audio/mpeg"
    assert ts._guess_audio_mime("video.MP4") == "video/mp4"


def test_openai_multipart_and_verbose_json_retry():
    calls: list[dict] = []

    def handler(req: httpx.Request):
        body = req.content.decode("latin1", errors="replace")
        calls.append(
            {
                "url": str(req.url),
                "ct": req.headers.get("content-type", ""),
                "body": body,
            }
        )
        if len(calls) == 1:
            return httpx.Response(
                400,
                json={
                    "error": {
                        "message": "response_format 'verbose_json' is not supported for this model",
                        "type": "invalid_request_error",
                        "code": "unsupported_value",
                    }
                },
            )
        return httpx.Response(
            200,
            json={"text": "We decided to launch on Friday."},
        )

    fake_client = OpenAI(
        api_key="sk-test-fake-key-123456",
        http_client=httpx.Client(transport=httpx.MockTransport(handler)),
    )

    with tempfile.TemporaryDirectory() as td:
        wav = _make_fake_mp3_bytes(Path(td), "demo.wav")
        with patch("openai.OpenAI", return_value=fake_client):
            res = ts._transcribe_openai_api(wav, "Team Meeting.WAV")

    assert res["transcription_engine"] == "openai_whisper_api"
    assert "We decided to launch on Friday." in res["transcript_text"]
    assert len(calls) == 2
    assert calls[0]["url"].endswith("/v1/audio/transcriptions")
    assert 'filename="recording.mp3"' in calls[0]["body"]
    assert "Content-Type: audio/mpeg" in calls[0]["body"]
    assert 'name="response_format"' in calls[1]["body"]
    assert "\r\n\r\njson\r\n" in calls[1]["body"]


def test_openai_http_400_surfaces_sanitized_message():
    def handler(_req: httpx.Request):
        return httpx.Response(
            400,
            json={
                "error": {
                    "message": "Audio file is corrupted. Key sk-secretvalue123456789012345 should never leak.",
                    "type": "invalid_request_error",
                    "code": "invalid_audio",
                }
            },
        )

    fake_client = OpenAI(
        api_key="sk-test-fake-key-123456",
        http_client=httpx.Client(transport=httpx.MockTransport(handler)),
    )

    with tempfile.TemporaryDirectory() as td:
        wav = _make_fake_mp3_bytes(Path(td), "bad.wav")
        with patch("openai.OpenAI", return_value=fake_client):
            try:
                ts._transcribe_openai_api(wav, "bad.wav")
                assert False, "Expected TranscriptionUnavailableError"
            except ts.TranscriptionUnavailableError as exc:
                msg = str(exc)
                assert "HTTP 400" in msg
                assert "Audio file is corrupted" in msg
                assert "sk-secretvalue" not in msg
                assert "[REDACTED_KEY]" in msg


def test_cloud_whisper_failure_falls_back_to_local_faster_whisper():
    with tempfile.TemporaryDirectory() as td:
        wav = _make_fake_mp3_bytes(Path(td), "fallback.wav")
        fake_status = {
            "available": True,
            "backend": "openai_whisper_api",
            "openai_api_configured": True,
            "local_faster_whisper": True,
            "local_openai_whisper": False,
        }
        with (
            patch.object(settings, "detect_whisper_status", return_value=fake_status),
            patch.object(
                ts,
                "_transcribe_openai_api",
                side_effect=ts.TranscriptionUnavailableError("OpenAI Whisper API returned HTTP 400: bad codec"),
            ),
            patch.object(
                ts,
                "_transcribe_faster_whisper",
                return_value={
                    "transcript_text": "[00:00:00] Speaker 1: We decided to ship Friday.",
                    "transcription_engine": "faster_whisper:tiny",
                },
            ) as mock_local,
        ):
            res = ts.transcribe_audio_file(wav, "fallback.wav")

    assert mock_local.called
    assert res["transcription_engine"] == "faster_whisper:tiny"
    assert "ship Friday" in res["transcript_text"]
