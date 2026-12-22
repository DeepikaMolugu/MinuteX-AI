from __future__ import annotations

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from app.config import settings
from app.database import init_db
from app.routers import auth, evaluation, items, meetings, system
from app.security import rate_limiter


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="MinuteXAI API",
    description="Intelligent Meeting Conversation Analyzer and Action-Item Extraction Backend",
    version="1.1.0",
    lifespan=lifespan,
)

# Strict CORS — no wildcard "*" origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "Accept"],
)


@app.middleware("http")
async def security_and_rate_limit_middleware(request: Request, call_next):
    path = request.url.path
    if settings.rate_limit_enabled and path.startswith("/api/") and path != "/api/health":
        client_ip = request.client.host if request.client else "unknown"
        if path.startswith("/api/auth/"):
            bucket, limit, window = "auth", 30, 60
        elif "/analyze-" in path or path.startswith("/api/evaluation/run"):
            bucket, limit, window = "analyze", 30, 60
        else:
            bucket, limit, window = "api", 180, 60

        allowed, retry_after = rate_limiter.check(bucket, client_ip, limit, window)
        if not allowed:
            return JSONResponse(
                status_code=429,
                content={"detail": "Rate limit exceeded. Please retry shortly."},
                headers={"Retry-After": str(retry_after)},
            )

    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response


app.include_router(system.router)
app.include_router(auth.router)
app.include_router(meetings.router)
app.include_router(items.router)
app.include_router(evaluation.router)


STATIC_DIR = Path(__file__).resolve().parent / "static"
if STATIC_DIR.exists():
    app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")


@app.get("/api")
def api_info():
    return {
        "name": "MinuteXAI API",
        "docs": "/docs",
        "health": "/api/health",
    }


@app.get("/", include_in_schema=False)
def serve_app():
    index_file = STATIC_DIR / "index.html"
    if index_file.exists():
        return FileResponse(str(index_file))
    return {"name": "MinuteXAI API", "docs": "/docs", "health": "/api/health"}
