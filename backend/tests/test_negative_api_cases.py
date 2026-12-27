def register_and_login(client, email: str) -> dict[str, str]:
    password = "Test12345!"
    register_response = client.post(
        "/auth/register",
        json={"email": email, "password": password},
    )
    assert register_response.status_code == 201

    login_response = client.post(
        "/auth/login",
        json={"email": email, "password": password},
    )
    assert login_response.status_code == 200
    return {"Authorization": f"Bearer {login_response.json()['access_token']}"}


def test_register_rejects_invalid_email(client):
    response = client.post(
        "/auth/register",
        json={"email": "not-an-email", "password": "Test12345!"},
    )

    assert response.status_code == 422


def test_register_rejects_short_password(client):
    response = client.post(
        "/auth/register",
        json={"email": "short-password@example.com", "password": "short"},
    )

    assert response.status_code == 422


def test_protected_endpoint_rejects_invalid_token(client):
    response = client.get(
        "/users/me",
        headers={"Authorization": "Bearer invalid-token"},
    )

    assert response.status_code == 401
    assert response.headers["www-authenticate"] == "Bearer"


def test_screen_time_rejects_zero_duration(client):
    headers = register_and_login(client, "zero-duration@example.com")

    response = client.post(
        "/screen-time",
        headers=headers,
        json={
            "app_name": "YouTube",
            "device": "phone",
            "duration_minutes": 0,
        },
    )

    assert response.status_code == 422


def test_screen_time_rejects_duration_over_one_day(client):
    headers = register_and_login(client, "long-duration@example.com")

    response = client.post(
        "/screen-time",
        headers=headers,
        json={
            "app_name": "YouTube",
            "device": "computer",
            "duration_minutes": 1441,
        },
    )

    assert response.status_code == 422


def test_habit_rejects_unsupported_frequency(client):
    headers = register_and_login(client, "invalid-frequency@example.com")

    response = client.post(
        "/habits",
        headers=headers,
        json={"name": "Read", "frequency": "monthly"},
    )

    assert response.status_code == 422


def test_user_cannot_update_another_users_habit(client):
    owner_headers = register_and_login(client, "habit-owner@example.com")
    other_headers = register_and_login(client, "other-user@example.com")

    create_response = client.post(
        "/habits",
        headers=owner_headers,
        json={"name": "Private habit", "frequency": "daily"},
    )
    assert create_response.status_code == 201
    habit_id = create_response.json()["id"]

    response = client.put(
        f"/habits/{habit_id}",
        headers=other_headers,
        json={
            "name": "Hijacked habit",
            "description": None,
            "frequency": "daily",
            "is_active": True,
        },
    )

    assert response.status_code == 404

    owner_read_response = client.get("/habits", headers=owner_headers)
    assert owner_read_response.status_code == 200
    assert owner_read_response.json()[0]["name"] == "Private habit"
