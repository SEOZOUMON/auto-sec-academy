from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models import ProgressStatus, UserRole


class UserCreate(BaseModel):
    email: str
    display_name: str = Field(min_length=2, max_length=120)
    language: str = Field(default="fr", pattern="^(fr|en)$")


class AuthRegister(BaseModel):
    email: str
    display_name: str = Field(min_length=2, max_length=120)
    password: str = Field(min_length=8, max_length=128)
    language: str = Field(default="fr", pattern="^(fr|en)$")


class AuthLogin(BaseModel):
    email: str
    password: str


class UserResponse(UserCreate):
    model_config = ConfigDict(from_attributes=True)

    id: int
    role: UserRole
    created_at: datetime


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class ModuleSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    title: str
    description: str
    level: str
    estimated_minutes: int


class LearningPathResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    title: str
    description: str
    level: str
    order_index: int
    modules: list[ModuleSummary]


class ModuleResponse(ModuleSummary):
    pass


class LessonResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    content: str
    order_index: int


class ModuleDetailResponse(ModuleSummary):
    lessons: list[LessonResponse]


class QuizOptionResponse(BaseModel):
    id: int
    text: str


class QuizQuestionResponse(BaseModel):
    id: int
    text: str
    options: list[QuizOptionResponse]


class QuizResponse(BaseModel):
    id: int
    passing_score: int
    questions: list[QuizQuestionResponse]


class QuizSubmission(BaseModel):
    answers: dict[int, int]


class QuizQuestionResult(BaseModel):
    question_id: int
    correct: bool
    explanation: str


class QuizResult(BaseModel):
    score: int
    passed: bool
    results: list[QuizQuestionResult]


class CommandResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    category: str
    syntax: str
    description: str
    usage_example: str
    risk_level: str
    official_url: str


class LabResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    title: str
    description: str
    objectives: str
    difficulty: str
    estimated_minutes: int
    scenario_type: str


class LabFlagSubmission(BaseModel):
    flag: str = Field(min_length=1, max_length=120)
    user_id: int | None = Field(default=None, gt=0)


class LabFlagResult(BaseModel):
    correct: bool
    points: int
    message: str
    attempt_id: int | None = None


class BadgeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    name: str
    description: str
    icon: str
    required_modules: int
    awarded_at: datetime


class DashboardProgressResponse(BaseModel):
    module_id: int
    module_title: str
    module_level: str
    status: ProgressStatus
    progress_percent: int
    updated_at: datetime


class DashboardResponse(BaseModel):
    user: UserResponse
    total_modules: int
    completed_modules: int
    progress_percent: int
    badges: list[BadgeResponse]
    recent_progress: list[DashboardProgressResponse]
    completed_labs: int
    total_lab_points: int


class ProgressUpdate(BaseModel):
    status: ProgressStatus
    progress_percent: int = Field(ge=0, le=100)


class ProgressResponse(ProgressUpdate):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    module_id: int
    completed_at: datetime | None
    updated_at: datetime
