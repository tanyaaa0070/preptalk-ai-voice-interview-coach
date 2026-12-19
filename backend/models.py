from typing import List, Literal, Optional
from pydantic import BaseModel, Field, field_validator


class StartInterviewRequest(BaseModel):
    candidate_name: str = Field(..., min_length=1, max_length=100)
    role: str = Field(..., min_length=2, max_length=100)
    custom_role: Optional[str] = Field(default=None, max_length=120)
    experience_level: Literal["Fresher", "Experienced"]
    language: Literal["English", "Hindi"] = "English"
    duration_minutes: Literal[5, 10] = 5

    @field_validator("candidate_name", "role")
    @classmethod
    def strip_required(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be empty.")
        return cleaned

    @field_validator("custom_role")
    @classmethod
    def strip_optional(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None

    @property
    def effective_role(self) -> str:
        if self.role.lower() == "custom" and self.custom_role:
            return self.custom_role
        return self.role


class MessageItem(BaseModel):
    id: Optional[int] = None
    sender: Literal["ai", "user"]
    content: str
    timestamp: str


class StartInterviewResponse(BaseModel):
    session_id: str
    candidate_name: str
    role: str
    experience_level: str
    language: str
    duration_minutes: int
    started_at: str
    interviewer_message: str
    question_count: int


class RespondInterviewRequest(BaseModel):
    session_id: str = Field(..., min_length=1)
    user_message: str = Field(default="", max_length=4000)
    elapsed_seconds: Optional[int] = Field(default=None, ge=0, le=3600)

    @field_validator("session_id")
    @classmethod
    def strip_session(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("session_id is required.")
        return cleaned


class RespondInterviewResponse(BaseModel):
    session_id: str
    interviewer_message: str
    question_count: int
    should_wrap_up: bool
    answer_was_empty: bool = False


class EndInterviewRequest(BaseModel):
    session_id: str = Field(..., min_length=1)
    elapsed_seconds: Optional[int] = Field(default=None, ge=0, le=3600)


class PerformanceReport(BaseModel):
    overall_score: int = Field(..., ge=0, le=100)
    technical_score: int = Field(..., ge=0, le=100)
    communication_score: int = Field(..., ge=0, le=100)
    confidence_clarity_feedback: str
    strong_points: List[str]
    areas_to_improve: List[str]
    better_answer_suggestions: List[str]
    recommended_topics: List[str] = Field(..., min_length=1, max_length=5)
    overall_assessment: str
    evaluation_note: str


class EndInterviewResponse(BaseModel):
    session_id: str
    candidate_name: str
    role: str
    experience_level: str
    language: str
    duration_minutes: int
    started_at: str
    ended_at: str
    elapsed_seconds: int
    question_count: int
    report: PerformanceReport
    transcript: List[MessageItem]


class InterviewHistoryItem(BaseModel):
    session_id: str
    candidate_name: str
    role: str
    experience_level: str
    language: str
    duration_minutes: int
    started_at: str
    ended_at: Optional[str] = None
    elapsed_seconds: int
    status: str
    overall_score: Optional[int] = None
    technical_score: Optional[int] = None
    communication_score: Optional[int] = None
    question_count: int
    areas_to_improve: List[str] = Field(default_factory=list)
    recommended_topics: List[str] = Field(default_factory=list)
    overall_assessment: Optional[str] = None


class HistoryResponse(BaseModel):
    total_completed: int
    average_score: float
    improvement_suggestions: List[str]
    interviews: List[InterviewHistoryItem]
