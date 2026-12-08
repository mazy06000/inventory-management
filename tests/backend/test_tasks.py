"""Tests for the /api/tasks endpoints (previously missing, so task creation always 404'd)."""


def test_create_toggle_delete_task(client):
    payload = {"title": "Check dock 4", "priority": "high", "dueDate": "2025-10-20"}
    created = client.post("/api/tasks", json=payload)
    assert created.status_code == 201
    task = created.json()
    assert task["id"] >= 1000  # must not collide with the client's demo task ids 1-4
    assert task["status"] == "pending"

    assert task in client.get("/api/tasks").json()

    toggled = client.patch(f"/api/tasks/{task['id']}")
    assert toggled.status_code == 200
    assert toggled.json()["status"] == "completed"

    assert client.delete(f"/api/tasks/{task['id']}").status_code == 200
    assert task["id"] not in [t["id"] for t in client.get("/api/tasks").json()]


def test_create_task_rejects_bad_input(client):
    assert client.post("/api/tasks", json={"title": "", "priority": "high", "dueDate": "2025-10-20"}).status_code == 422
    assert client.post("/api/tasks", json={"title": "x", "priority": "urgent", "dueDate": "2025-10-20"}).status_code == 422
    assert client.post("/api/tasks", json={"title": "x", "priority": "low", "dueDate": "tomorrow"}).status_code == 422


def test_unknown_task_returns_404(client):
    assert client.delete("/api/tasks/999999").status_code == 404
    assert client.patch("/api/tasks/999999").status_code == 404
