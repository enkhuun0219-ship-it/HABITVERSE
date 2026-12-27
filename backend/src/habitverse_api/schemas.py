from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field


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
