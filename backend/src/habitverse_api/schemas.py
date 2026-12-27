from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: EmailStr
    created_at: datetime


class ProfileCreate(BaseModel):
    age_group: str = Field(min_length=1, max_length=30)
    interests: list[str] = Field(default_factory=list)
    goals: list[str] = Field(default_factory=list)
    daily_free_time: int = Field(ge=0, le=1440)
    habits_to_improve: list[str] = Field(default_factory=list)


class ProfileResponse(ProfileCreate):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    created_at: datetime
    updated_at: datetime


class ScreenTimeCreate(BaseModel):
    app_name: str = Field(min_length=1, max_length=100)
    device: str = Field(min_length=1, max_length=20)
    duration_minutes: int = Field(gt=0, le=1440)
    usage_date: date | None = None

    @field_validator("app_name")
    @classmethod
    def validate_app_name(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("App name cannot be empty")
        return value

    @field_validator("device")
    @classmethod
    def validate_device(cls, value: str) -> str:
        value = value.strip().lower()
        if value not in {"phone", "computer"}:
            raise ValueError("Device must be phone or computer")
        return value


class ScreenTimeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    app_name: str
    device: str
    duration_minutes: int
    usage_date: date
    created_at: datetime


# Habit schemas
class HabitCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    description: str | None = Field(default=None, max_length=500)
    frequency: str = Field(default="daily", pattern="^(daily|weekly)$")

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Habit name cannot be empty")
        return value


class HabitUpdate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    description: str | None = Field(default=None, max_length=500)
    frequency: str = Field(pattern="^(daily|weekly)$")
    is_active: bool

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Habit name cannot be empty")
        return value


class HabitResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    name: str
    description: str | None
    frequency: str
    is_active: bool
    created_at: datetime


class HabitCompletionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    habit_id: int
    user_id: int
    completion_date: date
    completed_at: datetime


class RecommendationResponse(BaseModel):
    id: str
    title: str
    category: str
    description: str
    reason: str
    estimated_minutes: int
    action: str
