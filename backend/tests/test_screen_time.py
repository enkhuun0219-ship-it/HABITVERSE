from fastapi.testclient import TestClient

from habitverse_api.main import app

client = TestClient(app)


def get_auth_headers():
    email = "screen_time_test@example.com"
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


def test_screen_time_requires_authentication():
    response = client.get("/screen-time")

    assert response.status_code == 401


def test_create_screen_time_entry():
    headers = get_auth_headers()

    response = client.post(
        "/screen-time",
        headers=headers,
        json={
            "app_name": "YouTube",
            "device": "phone",
            "duration_minutes": 45,
        },
    )

    assert response.status_code == 201
    assert response.json()["app_name"] == "YouTube"
    assert response.json()["device"] == "phone"
    assert response.json()["duration_minutes"] == 45


def test_get_screen_time_entries():
    headers = get_auth_headers()

    response = client.get("/screen-time", headers=headers)

    assert response.status_code == 200
    assert isinstance(response.json(), list)


def test_delete_screen_time_entry():
    headers = get_auth_headers()

    create_response = client.post(
        "/screen-time",
        headers=headers,
        json={
            "app_name": "Instagram",
            "device": "phone",
            "duration_minutes": 30,
        },
    )

    entry_id = create_response.json()["id"]

    delete_response = client.delete(
        f"/screen-time/{entry_id}",
        headers=headers,
    )

    assert delete_response.status_code == 200

    get_response = client.get("/screen-time", headers=headers)

    assert all(entry["id"] != entry_id for entry in get_response.json())


def test_screen_time_entry_not_found():
    headers = get_auth_headers()

    response = client.delete(
        "/screen-time/999999",
        headers=headers,
    )

    assert response.status_code == 404


def test_screen_time_invalid_device():
    headers = get_auth_headers()

    response = client.post(
        "/screen-time",
        headers=headers,
        json={
            "app_name": "YouTube",
            "device": "tablet",
            "duration_minutes": 45,
        },
    )

    assert response.status_code == 422
