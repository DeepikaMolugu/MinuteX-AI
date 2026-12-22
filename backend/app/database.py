from __future__ import annotations

from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from app.config import settings

connect_args = {}
if settings.database_url.startswith("sqlite"):
    connect_args = {"check_same_thread": False}

engine = create_engine(
    settings.database_url,
    connect_args=connect_args,
    pool_pre_ping=True,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def ensure_schema_migrations() -> None:
    """
    Idempotent non-destructive migration helper.
    Ensures required indexes exist without ever dropping or overwriting user data.
    """
    inspector = inspect(engine)
    tables = set(inspector.get_table_names())
    if not tables:
        return

    index_statements = [
        ("meetings", "CREATE INDEX IF NOT EXISTS idx_meetings_user ON meetings (user_id)"),
        ("decisions", "CREATE INDEX IF NOT EXISTS idx_decisions_meeting ON decisions (meeting_id)"),
        ("action_items", "CREATE INDEX IF NOT EXISTS idx_action_items_meeting ON action_items (meeting_id)"),
        ("action_items", "CREATE INDEX IF NOT EXISTS idx_action_items_status ON action_items (status)"),
        ("unresolved_points", "CREATE INDEX IF NOT EXISTS idx_unresolved_meeting ON unresolved_points (meeting_id)"),
        ("evaluation_results", "CREATE INDEX IF NOT EXISTS idx_eval_user ON evaluation_results (user_id)"),
    ]
    with engine.begin() as conn:
        for table_name, stmt in index_statements:
            if table_name in tables:
                conn.execute(text(stmt))


def check_db_health() -> bool:
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return True
    except Exception:
        return False


def init_db() -> None:
    from app import models  # noqa: F401

    Base.metadata.create_all(bind=engine)
    ensure_schema_migrations()
