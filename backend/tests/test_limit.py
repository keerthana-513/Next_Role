from fastapi.testclient import TestClient

import limit
from main import app


def test_limit_is_per_user():
    limit.hits.clear()
    client = TestClient(app)

    def post(user):
        return client.post("/chat", json={}, headers={"Authorization": user}).status_code

    assert all(post("a") != 429 for _ in range(limit.LIMIT))
    assert post("a") == 429
    assert post("b") != 429
    limit.hits.clear()
