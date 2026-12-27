import os
from datetime import date, timedelta

import jwt
from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from sqlalchemy import text
from sqlalchemy.orm import Session

from . import models
from .database import Base, SessionLocal, engine
from .recommendation_engine import build_recommendations
from .schemas import (
    HabitCompletionResponse,
    HabitCreate,
    HabitResponse,
    HabitUpdate,
    ProfileCreate,
    ProfileResponse,
    RecommendationResponse,
    ScreenTimeCreate,
    ScreenTimeResponse,
    TokenResponse,
    UserCreate,
    UserLogin,
    UserResponse,
)
from .security import (
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)

# Database initialization
Base.metadata.create_all(bind=engine)

# FastAPI application
app = FastAPI(
    title="HABITVERSE API",
    description="Personalized digital wellbeing and habit-building platform",
    version="0.1.0",
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
        ).split(",")
        if origin.strip()
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Authentication
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/token")


# Database dependency
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# Current authenticated user
def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
):
    credentials_error = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired token",
        headers={"WWW-Authenticate": "Bearer"},
    )

    try:
        payload = decode_access_token(token)
    except jwt.InvalidTokenError:
        raise credentials_error from None

    email = payload.get("sub")

    if not email:
        raise credentials_error

    user = db.query(models.User).filter(models.User.email == email).first()

    if user is None:
        raise credentials_error

    return user


# Find a habit belonging to the current user
def get_owned_habit(
    habit_id: int,
    user_id: int,
    db: Session,
):
    habit = (
        db.query(models.Habit)
        .filter(
            models.Habit.id == habit_id,
            models.Habit.user_id == user_id,
        )
        .first()
    )

    if habit is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Habit not found",
        )

    return habit


# Home
@app.get("/")
def home():
    return {
        "message": "Welcome to HABITVERSE!",
        "status": "running",
    }


# Health check
@app.get("/health")
def health_check():
    return {"status": "healthy"}


# Database health check
@app.get("/db-health")
def database_health():
    with engine.connect() as connection:
        connection.execute(text("SELECT 1"))

    return {"database": "connected"}


# Register
@app.post(
    "/auth/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
def register(
    user: UserCreate,
    db: Session = Depends(get_db),
):
    existing_user = (
        db.query(models.User).filter(models.User.email == user.email).first()
    )

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already registered",
        )

    new_user = models.User(
        email=user.email,
        hashed_password=hash_password(user.password),
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return new_user


# Login
@app.post("/auth/login", response_model=TokenResponse)
def login(
    user: UserLogin,
    db: Session = Depends(get_db),
):
    existing_user = (
        db.query(models.User).filter(models.User.email == user.email).first()
    )

    if not existing_user or not verify_password(
        user.password,
        existing_user.hashed_password,
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
        )

    token = create_access_token(existing_user.email)

    return {
        "access_token": token,
        "token_type": "bearer",
    }


# OAuth2 login for Swagger
@app.post("/auth/token", response_model=TokenResponse)
def login_for_access_token(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    existing_user = (
        db.query(models.User).filter(models.User.email == form_data.username).first()
    )

    if not existing_user or not verify_password(
        form_data.password,
        existing_user.hashed_password,
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = create_access_token(existing_user.email)

    return {
        "access_token": token,
        "token_type": "bearer",
    }


# Get current user
@app.get("/users/me", response_model=UserResponse)
def read_my_profile(
    current_user: models.User = Depends(get_current_user),
):
    return current_user


# Get user profile
@app.get("/users/me/profile", response_model=ProfileResponse)
def get_my_profile(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = (
        db.query(models.Profile)
        .filter(models.Profile.user_id == current_user.id)
        .first()
    )

    if profile is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Profile not found. Please create your profile.",
        )

    return profile


# Create or update user profile
@app.put("/users/me/profile", response_model=ProfileResponse)
def create_or_update_profile(
    profile_data: ProfileCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = (
        db.query(models.Profile)
        .filter(models.Profile.user_id == current_user.id)
        .first()
    )

    if profile is None:
        profile = models.Profile(
            user_id=current_user.id,
            **profile_data.model_dump(),
        )
        db.add(profile)
    else:
        for field, value in profile_data.model_dump().items():
            setattr(profile, field, value)

    db.commit()
    db.refresh(profile)

    return profile


# Create screen time entry
@app.post(
    "/screen-time",
    response_model=ScreenTimeResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_screen_time(
    entry_data: ScreenTimeCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    entry = models.ScreenTimeEntry(
        user_id=current_user.id,
        app_name=entry_data.app_name,
        device=entry_data.device,
        duration_minutes=entry_data.duration_minutes,
        usage_date=entry_data.usage_date or date.today(),
    )

    db.add(entry)
    db.commit()
    db.refresh(entry)

    return entry


# Get current user's screen time entries
@app.get("/screen-time", response_model=list[ScreenTimeResponse])
def get_screen_time(
    usage_date: date | None = None,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(models.ScreenTimeEntry).filter(
        models.ScreenTimeEntry.user_id == current_user.id
    )

    if usage_date is not None:
        query = query.filter(models.ScreenTimeEntry.usage_date == usage_date)

    return query.order_by(
        models.ScreenTimeEntry.usage_date.desc(),
        models.ScreenTimeEntry.created_at.desc(),
    ).all()


# Delete screen time entry
@app.delete("/screen-time/{entry_id}")
def delete_screen_time(
    entry_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    entry = (
        db.query(models.ScreenTimeEntry)
        .filter(
            models.ScreenTimeEntry.id == entry_id,
            models.ScreenTimeEntry.user_id == current_user.id,
        )
        .first()
    )

    if entry is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Screen time entry not found",
        )

    db.delete(entry)
    db.commit()

    return {"message": "Screen time entry deleted successfully"}


# Create habit
@app.post(
    "/habits",
    response_model=HabitResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_habit(
    habit_data: HabitCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    habit = models.Habit(
        user_id=current_user.id,
        **habit_data.model_dump(),
    )

    db.add(habit)
    db.commit()
    db.refresh(habit)

    return habit


# Get current user's habits
@app.get("/habits", response_model=list[HabitResponse])
def get_habits(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(models.Habit)
        .filter(models.Habit.user_id == current_user.id)
        .order_by(models.Habit.created_at.desc())
        .all()
    )


# Update habit
@app.put("/habits/{habit_id}", response_model=HabitResponse)
def update_habit(
    habit_id: int,
    habit_data: HabitUpdate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    habit = get_owned_habit(habit_id, current_user.id, db)

    for field, value in habit_data.model_dump().items():
        setattr(habit, field, value)

    db.commit()
    db.refresh(habit)

    return habit


# Delete habit
@app.delete("/habits/{habit_id}")
def delete_habit(
    habit_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    habit = get_owned_habit(habit_id, current_user.id, db)

    db.delete(habit)
    db.commit()

    return {"message": "Habit deleted successfully"}


# Mark habit as completed
@app.post(
    "/habits/{habit_id}/complete",
    response_model=HabitCompletionResponse,
    status_code=status.HTTP_201_CREATED,
)
def complete_habit(
    habit_id: int,
    completion_date: date | None = None,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    habit = get_owned_habit(habit_id, current_user.id, db)

    if not habit.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot complete an inactive habit",
        )

    selected_date = completion_date or date.today()

    existing_completion = (
        db.query(models.HabitCompletion)
        .filter(
            models.HabitCompletion.habit_id == habit.id,
            models.HabitCompletion.completion_date == selected_date,
        )
        .first()
    )

    if existing_completion:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Habit already completed for this date",
        )

    completion = models.HabitCompletion(
        habit_id=habit.id,
        user_id=current_user.id,
        completion_date=selected_date,
    )

    db.add(completion)
    db.commit()
    db.refresh(completion)

    return completion


# Get habit streak
@app.get("/habits/{habit_id}/streak")
def get_habit_streak(
    habit_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    habit = get_owned_habit(habit_id, current_user.id, db)

    completed_dates = {
        item[0]
        for item in (
            db.query(models.HabitCompletion.completion_date)
            .filter(models.HabitCompletion.habit_id == habit.id)
            .all()
        )
    }

    today = date.today()

    # A streak remains active until the end of today.
    current_date = today if today in completed_dates else today - timedelta(days=1)

    streak = 0

    while current_date in completed_dates:
        streak += 1
        current_date -= timedelta(days=1)

    return {
        "habit_id": habit.id,
        "habit_name": habit.name,
        "current_streak": streak,
        "last_completed_date": (
            max(completed_dates).isoformat() if completed_dates else None
        ),
    }


# Personalized, explainable recommendations
@app.get(
    "/recommendations",
    response_model=list[RecommendationResponse],
)
def get_recommendations(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = (
        db.query(models.Profile)
        .filter(models.Profile.user_id == current_user.id)
        .first()
    )
    screen_time_entries = (
        db.query(models.ScreenTimeEntry)
        .filter(
            models.ScreenTimeEntry.user_id == current_user.id,
            models.ScreenTimeEntry.usage_date >= date.today() - timedelta(days=6),
        )
        .order_by(models.ScreenTimeEntry.usage_date.desc())
        .limit(500)
        .all()
    )
    habits = (
        db.query(models.Habit)
        .filter(
            models.Habit.user_id == current_user.id,
            models.Habit.is_active.is_(True),
        )
        .all()
    )
    return build_recommendations(profile, screen_time_entries, habits)
