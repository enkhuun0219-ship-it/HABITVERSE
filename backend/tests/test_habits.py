from fastapi.testclient import TestClient

from habitverse_api.main import app

client = TestClient(app)


def get_auth_headers():
    email = "habits_test@example.com"
    password = "testpassword123"

    client.post(
        "/auth/register",
        json={"email": email, "password": password},
    )

    response = client.post(
        "/auth/login",
        json={"email": email, "password": password},
    )

    token = response.json()["access_token"]

    return {"Authorization": f"Bearer {token}"}


def test_create_habit():
    headers = get_auth_headers()

    response = client.post(
        "/habits",
        headers=headers,
        json={
            "name": "Read books",
            "description": "Read for 20 minutes",
            "frequency": "daily",
        },
    )

    assert response.status_code == 201
    assert response.json()["name"] == "Read books"
    assert response.json()["frequency"] == "daily"


def test_get_habits():
    headers = get_auth_headers()

    response = client.get("/habits", headers=headers)

    assert response.status_code == 200
    assert isinstance(response.json(), list)


def test_update_habit():
    headers = get_auth_headers()

    create_response = client.post(
        "/habits",
        headers=headers,
        json={"name": "Exercise", "frequency": "daily"},
    )

    habit_id = create_response.json()["id"]

    response = client.put(
        f"/habits/{habit_id}",
        headers=headers,
        json={
            "name": "Morning exercise",
            "description": "Exercise for 30 minutes",
            "frequency": "daily",
            "is_active": True,
        },
    )

    assert response.status_code == 200
    assert response.json()["name"] == "Morning exercise"


def test_delete_habit():
    headers = get_auth_headers()

    create_response = client.post(
        "/habits",
        headers=headers,
        json={"name": "Meditation", "frequency": "daily"},
    )

    habit_id = create_response.json()["id"]

    response = client.delete(
        f"/habits/{habit_id}",
        headers=headers,
    )

    assert response.status_code == 200

    get_response = client.get("/habits", headers=headers)

    assert all(habit["id"] != habit_id for habit in get_response.json())


def test_complete_habit():
    headers = get_auth_headers()

    create_response = client.post(
        "/habits",
        headers=headers,
        json={"name": "Drink water", "frequency": "daily"},
    )

    habit_id = create_response.json()["id"]

    response = client.post(
        f"/habits/{habit_id}/complete",
        headers=headers,
    )

    assert response.status_code == 201
    assert response.json()["habit_id"] == habit_id


def test_get_habit_streak():
    headers = get_auth_headers()

    create_response = client.post(
        "/habits",
        headers=headers,
        json={"name": "Walk daily", "frequency": "daily"},
    )

    habit_id = create_response.json()["id"]

    client.post(
        f"/habits/{habit_id}/complete",
        headers=headers,
    )

    response = client.get(
        f"/habits/{habit_id}/streak",
        headers=headers,
    )

    assert response.status_code == 200
    assert response.json()["current_streak"] == 1


def test_habits_require_authentication():
    response = client.get("/habits")

    assert response.status_code == 401


def test_complete_habit_twice():
    headers = get_auth_headers()

    create_response = client.post(
        "/habits",
        headers=headers,
        json={"name": "Study Python", "frequency": "daily"},
    )

    habit_id = create_response.json()["id"]

    first_response = client.post(
        f"/habits/{habit_id}/complete",
        headers=headers,
    )

    second_response = client.post(
        f"/habits/{habit_id}/complete",
        headers=headers,
    )

    assert first_response.status_code == 201
    assert second_response.status_code == 409
