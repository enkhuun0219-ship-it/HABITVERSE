"""Explainable hybrid recommendations based on profile and usage signals."""

from collections import defaultdict

APP_CATEGORIES = {
    "instagram": "social",
    "tiktok": "social",
    "facebook": "social",
    "x": "social",
    "twitter": "social",
    "youtube": "video",
    "netflix": "video",
    "twitch": "video",
    "reddit": "social",
    "games": "gaming",
    "gaming": "gaming",
}


def _category_for_app(app_name: str) -> str:
    name = app_name.casefold()
    return next(
        (category for key, category in APP_CATEGORIES.items() if key in name),
        "other",
    )


def build_recommendations(profile, screen_time_entries, habits):
    """Return a small, ranked set of practical recommendations.

    The ranking combines onboarding interests/goals, recorded app usage, and
    active habits. It is deterministic and works without an external AI key.
    """
    recommendations = []
    if profile is None:
        return [
            {
                "id": "balanced-break",
                "title": "Plan a balanced 15-minute break",
                "category": "Digital wellbeing",
                "description": "Step away from your screen and choose a relaxing offline activity.",
                "reason": "Complete your profile to receive more tailored suggestions.",
                "estimated_minutes": 15,
                "action": "Take a mindful break",
            }
        ]

    category_minutes = defaultdict(int)
    for entry in screen_time_entries:
        category_minutes[_category_for_app(entry.app_name)] += entry.duration_minutes

    social_minutes = category_minutes["social"]
    video_minutes = category_minutes["video"]
    interests = {
        str(item).casefold() for item in (getattr(profile, "interests", None) or [])
    }
    goals = {str(item).casefold() for item in (getattr(profile, "goals", None) or [])}

    if social_minutes >= 60:
        recommendations.append(
            {
                "id": "social-reset",
                "title": "Try a mindful social break",
                "category": "Digital wellbeing",
                "description": "Take a 10-minute break away from social apps. Stretch, get water, or step outside.",
                "reason": f"Your recorded social-app use adds up to {social_minutes} minutes.",
                "estimated_minutes": 10,
                "action": "Start a 10-minute offline break",
            }
        )
    if video_minutes >= 60:
        recommendations.append(
            {
                "id": "video-boundary",
                "title": "Set a video-watching boundary",
                "category": "Screen-time balance",
                "description": "Choose one video to watch intentionally, then close the app when it ends.",
                "reason": f"Your recorded video-app use adds up to {video_minutes} minutes.",
                "estimated_minutes": 5,
                "action": "Plan your next viewing session",
            }
        )

    interest_map = [
        (
            "reading",
            "Read for 10 minutes",
            "Choose a short article or a few pages of a book.",
            "Learning",
        ),
        (
            "fitness",
            "Move your body",
            "Take a brisk walk or do a short mobility routine.",
            "Movement",
        ),
        (
            "music",
            "Make time for music",
            "Listen actively to an album or practise an instrument.",
            "Creativity",
        ),
        (
            "language",
            "Practise a language",
            "Learn five useful words and use them in a sentence.",
            "Learning",
        ),
        (
            "art",
            "Create something small",
            "Sketch, write, or make a small creative piece.",
            "Creativity",
        ),
        (
            "meditation",
            "Reset with a breathing exercise",
            "Try a calm, guided breathing session.",
            "Mindfulness",
        ),
    ]
    for key, title, description, category in interest_map:
        if any(key in value for value in interests | goals):
            recommendations.append(
                {
                    "id": f"interest-{key}",
                    "title": title,
                    "category": category,
                    "description": description,
                    "reason": f"This matches an interest or goal in your profile: {key}.",
                    "estimated_minutes": 10,
                    "action": "Add this to your free-time plan",
                }
            )

    if not habits:
        recommendations.append(
            {
                "id": "first-habit",
                "title": "Start with one tiny habit",
                "category": "Habit building",
                "description": "Pick one action that takes five minutes or less and repeat it daily.",
                "reason": "You have not created an active habit yet.",
                "estimated_minutes": 5,
                "action": "Create your first habit",
            }
        )
    elif len(habits) >= 5:
        recommendations.append(
            {
                "id": "habit-focus",
                "title": "Focus on consistency",
                "category": "Habit building",
                "description": "Choose one priority habit for today instead of trying to do everything at once.",
                "reason": f"You currently have {len(habits)} active habits.",
                "estimated_minutes": 5,
                "action": "Review your active habits",
            }
        )

    if not recommendations:
        recommendations.append(
            {
                "id": "balanced-break",
                "title": "Plan a balanced 15-minute break",
                "category": "Digital wellbeing",
                "description": "Step away from your screen and choose a relaxing offline activity.",
                "reason": "A balanced break is a useful starting point while HABITVERSE learns your routine.",
                "estimated_minutes": 15,
                "action": "Take a mindful break",
            }
        )

    # Keep the response varied and compact; do not infer diagnoses or label usage as harmful.
    return recommendations[:6]
