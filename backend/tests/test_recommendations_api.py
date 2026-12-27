from fastapi.testclient import TestClient

from habitverse_api.main import app

client = TestClient(app)


def auth_headers():
    email = "recommendations_api_test@example.com"
    password = "testpassword123"
    client.post("/auth/register", json={"email": email, "password": password})
    response = client.post("/auth/login", json={"email": email, "password": password})
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def test_recommendations_endpoint_returns_explainable_items():
    response = client.get("/recommendations", headers=auth_headers())
    assert response.status_code == 200
    assert isinstance(response.json(), list)
    assert response.json()
    assert {
        "id",
        "title",
        "category",
        "description",
        "reason",
        "estimated_minutes",
        "action",
    } <= set(response.json()[0])


def test_recommendations_endpoint_requires_authentication():
    response = client.get("/recommendations")
    assert response.status_code == 401
