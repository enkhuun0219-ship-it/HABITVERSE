def create_user_and_token(client):
    client.post(
        "/auth/register",
        json={
            "email": "profile@example.com",
            "password": "Test12345!",
        },
    )

    response = client.post(
        "/auth/token",
        data={
            "username": "profile@example.com",
            "password": "Test12345!",
        },
    )

    return response.json()["access_token"]


def test_profile_requires_authentication(client):
    response = client.get("/users/me/profile")

    assert response.status_code == 401


def test_create_and_read_profile(client):
    token = create_user_and_token(client)

    headers = {"Authorization": f"Bearer {token}"}

    profile_data = {
        "age_group": "18-24",
        "interests": ["Programming", "Fitness"],
        "goals": ["Reduce screen time", "Build healthy habits"],
        "daily_free_time": 120,
        "habits_to_improve": ["Excessive scrolling"],
    }

    create_response = client.put(
        "/users/me/profile",
        json=profile_data,
        headers=headers,
    )

    assert create_response.status_code == 200
    assert create_response.json()["age_group"] == "18-24"
    assert create_response.json()["daily_free_time"] == 120

    read_response = client.get(
        "/users/me/profile",
        headers=headers,
    )

    assert read_response.status_code == 200
    assert read_response.json()["interests"] == [
        "Programming",
        "Fitness",
    ]


def test_update_existing_profile(client):
    token = create_user_and_token(client)
    headers = {"Authorization": f"Bearer {token}"}

    first_profile = {
        "age_group": "18-24",
        "interests": ["Programming"],
        "goals": ["Learn coding"],
        "daily_free_time": 60,
        "habits_to_improve": ["Scrolling"],
    }

    client.put(
        "/users/me/profile",
        json=first_profile,
        headers=headers,
    )

    updated_profile = {
        "age_group": "18-24",
        "interests": ["Programming", "Reading"],
        "goals": ["Improve productivity"],
        "daily_free_time": 120,
        "habits_to_improve": ["Procrastination"],
    }

    response = client.put(
        "/users/me/profile",
        json=updated_profile,
        headers=headers,
    )

    assert response.status_code == 200
    assert response.json()["daily_free_time"] == 120
    assert response.json()["goals"] == ["Improve productivity"]


def test_profile_validation(client):
    token = create_user_and_token(client)
    headers = {"Authorization": f"Bearer {token}"}

    invalid_data = {
        "age_group": "18-24",
        "interests": ["Programming"],
        "goals": ["Improve productivity"],
        "daily_free_time": 2000,
        "habits_to_improve": ["Scrolling"],
    }

    response = client.put(
        "/users/me/profile",
        json=invalid_data,
        headers=headers,
    )

    assert response.status_code == 422
