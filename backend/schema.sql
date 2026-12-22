-- MinuteXAI - PostgreSQL / Supabase Schema
-- Compatible with Supabase SQL Editor and standard PostgreSQL 14+

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'Member',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS meetings (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    title VARCHAR(255) NOT NULL,
    meeting_date VARCHAR(50) NOT NULL,
    source_type VARCHAR(30) NOT NULL DEFAULT 'paste', -- paste | transcript_file | audio_file | demo
    original_filename VARCHAR(255),
    analysis_engine VARCHAR(50) NOT NULL DEFAULT 'nlp_local', -- openai | gemini | nlp_local
    analysis_mode_label VARCHAR(120) NOT NULL DEFAULT 'Rule-based NLP Engine',
    short_summary TEXT NOT NULL DEFAULT '',
    detailed_summary TEXT NOT NULL DEFAULT '',
    topics_json TEXT NOT NULL DEFAULT '[]',
    highlights_json TEXT NOT NULL DEFAULT '[]',
    participants_json TEXT NOT NULL DEFAULT '[]',
    status VARCHAR(40) NOT NULL DEFAULT 'Analyzed',
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    warnings_json TEXT NOT NULL DEFAULT '[]',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS transcripts (
    id SERIAL PRIMARY KEY,
    meeting_id INTEGER UNIQUE NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
    raw_text TEXT NOT NULL,
    segments_json TEXT NOT NULL DEFAULT '[]',
    word_count INTEGER NOT NULL DEFAULT 0,
    speaker_count INTEGER NOT NULL DEFAULT 0,
    has_timestamps BOOLEAN NOT NULL DEFAULT FALSE,
    transcription_engine VARCHAR(60),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS decisions (
    id SERIAL PRIMARY KEY,
    meeting_id INTEGER NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
    description TEXT NOT NULL,
    classification VARCHAR(40) NOT NULL DEFAULT 'explicit', -- explicit | interpretation
    interpretation_label VARCHAR(120),
    status VARCHAR(30) NOT NULL DEFAULT 'Needs Review', -- Confirmed | Needs Review | Rejected
    confidence NUMERIC(4, 2) NOT NULL DEFAULT 0.75,
    transcript_reference TEXT NOT NULL DEFAULT '',
    reference_status VARCHAR(60) NOT NULL DEFAULT 'Verified',
    segment_id VARCHAR(64),
    speaker VARCHAR(120),
    timestamp VARCHAR(40),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS action_items (
    id SERIAL PRIMARY KEY,
    meeting_id INTEGER NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
    description TEXT NOT NULL,
    owner VARCHAR(150) NOT NULL DEFAULT 'Owner not specified',
    deadline VARCHAR(80) NOT NULL DEFAULT 'Deadline not specified',
    deadline_iso VARCHAR(20),
    priority VARCHAR(20) NOT NULL DEFAULT 'Medium', -- High | Medium | Low
    status VARCHAR(30) NOT NULL DEFAULT 'Needs Review', -- Pending | Confirmed | Needs Review | Completed | Rejected
    is_ai_suggested BOOLEAN NOT NULL DEFAULT FALSE,
    confidence NUMERIC(4, 2) NOT NULL DEFAULT 0.75,
    transcript_reference TEXT NOT NULL DEFAULT '',
    reference_status VARCHAR(60) NOT NULL DEFAULT 'Verified',
    segment_id VARCHAR(64),
    speaker VARCHAR(120),
    timestamp VARCHAR(40),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS unresolved_points (
    id SERIAL PRIMARY KEY,
    meeting_id INTEGER NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
    description TEXT NOT NULL,
    point_type VARCHAR(40) NOT NULL DEFAULT 'Open Question', -- Open Question | Disagreement | Pending Decision | Follow-up Needed
    status VARCHAR(30) NOT NULL DEFAULT 'Needs Review', -- Confirmed | Needs Review | Resolved | Rejected
    transcript_reference TEXT NOT NULL DEFAULT '',
    reference_status VARCHAR(60) NOT NULL DEFAULT 'Verified',
    segment_id VARCHAR(64),
    speaker VARCHAR(120),
    timestamp VARCHAR(40),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS evaluation_results (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    title VARCHAR(255) NOT NULL,
    transcript_text TEXT NOT NULL,
    ground_truth_json TEXT NOT NULL,
    predicted_json TEXT NOT NULL,
    metrics_json TEXT NOT NULL,
    analysis_engine VARCHAR(50) NOT NULL DEFAULT 'nlp_local',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_meetings_user ON meetings(user_id);
CREATE INDEX IF NOT EXISTS idx_decisions_meeting ON decisions(meeting_id);
CREATE INDEX IF NOT EXISTS idx_action_items_meeting ON action_items(meeting_id);
CREATE INDEX IF NOT EXISTS idx_action_items_status ON action_items(status);
CREATE INDEX IF NOT EXISTS idx_unresolved_meeting ON unresolved_points(meeting_id);
