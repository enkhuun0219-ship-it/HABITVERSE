from types import SimpleNamespace

from habitverse_api.recommendation_engine import build_recommendations


def test_recommends_break_for_high_social_usage():
    profile = SimpleNamespace(interests=[], goals=[])
    entries = [SimpleNamespace(app_name="Instagram", duration_minutes=75)]
    results = build_recommendations(profile, entries, [])
    assert results[0]["id"] == "social-reset"
    assert "75 minutes" in results[0]["reason"]


def test_recommends_interest_activity_from_profile():
    profile = SimpleNamespace(interests=["Reading"], goals=[])
    results = build_recommendations(profile, [], [])
    assert any(item["id"] == "interest-reading" for item in results)


def test_recommends_first_habit_when_none_exist():
    profile = SimpleNamespace(interests=[], goals=[])
    results = build_recommendations(profile, [], [])
    assert any(item["id"] == "first-habit" for item in results)


def test_returns_general_suggestion_without_profile():
    results = build_recommendations(None, [], [])
    assert results
    assert results[0]["id"] == "balanced-break"
