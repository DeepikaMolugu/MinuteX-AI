from __future__ import annotations

from datetime import datetime
from typing import Any, Optional

from pydantic import BaseModel, ConfigDict, Field


class SignupRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=150)
    email: str = Field(..., min_length=5, max_length=255)
    password: str = Field(..., min_length=6, max_length=128)
    role: str = Field(default="Product Lead", max_length=50)


class LoginRequest(BaseModel):
    email: str
    password: str


class UserOut(BaseModel):
    id: int
    full_name: str
    email: str
    role: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class AuthResponse(BaseModel):
    token: str
    user: UserOut


class SegmentOut(BaseModel):
    segment_id: str
    index: int
    speaker: str
    timestamp: Optional[str] = None
    text: str


class DecisionCreate(BaseModel):
    description: str = Field(..., min_length=2)
    classification: str = Field(default="explicit")
    status: str = Field(default="Needs Review")
    transcript_reference: str = Field(default="")
    speaker: Optional[str] = None
    timestamp: Optional[str] = None
    segment_id: Optional[str] = None
    notes: Optional[str] = None


class DecisionUpdate(BaseModel):
    description: Optional[str] = None
    classification: Optional[str] = None
    status: Optional[str] = None
    notes: Optional[str] = None
    transcript_reference: Optional[str] = None


class ActionItemCreate(BaseModel):
    meeting_id: Optional[int] = None
    description: str = Field(..., min_length=2)
    owner: str = Field(default="Owner not specified")
    deadline: str = Field(default="Deadline not specified")
    priority: str = Field(default="Medium")
    status: str = Field(default="Pending")
    transcript_reference: str = Field(default="")
    speaker: Optional[str] = None
    timestamp: Optional[str] = None
    segment_id: Optional[str] = None


class ActionItemUpdate(BaseModel):
    description: Optional[str] = None
    owner: Optional[str] = None
    deadline: Optional[str] = None
    priority: Optional[str] = None
    status: Optional[str] = None
    transcript_reference: Optional[str] = None


class UnresolvedUpdate(BaseModel):
    description: Optional[str] = None
    point_type: Optional[str] = None
    status: Optional[str] = None


class AnalyzeTextRequest(BaseModel):
    title: str = Field(..., min_length=2, max_length=255)
    meeting_date: str = Field(..., min_length=4, max_length=50)
    transcript: str = Field(..., min_length=20, max_length=200000)
    provider: Optional[str] = Field(default="auto")
    is_demo: bool = False


class EvaluationActionGT(BaseModel):
    description: str
    owner: str = "Owner not specified"
    deadline: str = "Deadline not specified"


class EvaluationRunRequest(BaseModel):
    title: str = Field(default="Evaluation Run", max_length=255)
    transcript: str = Field(..., min_length=20, max_length=200000)
    meeting_date: Optional[str] = None
    ground_truth_decisions: list[str] = Field(default_factory=list)
    ground_truth_action_items: list[EvaluationActionGT] = Field(default_factory=list)
    similarity_threshold: float = Field(default=0.35, ge=0.1, le=0.95)
    provider: Optional[str] = Field(default="auto")


class RegenerateRequest(BaseModel):
    refresh_summary: bool = True
    notes: Optional[str] = None
