import unittest

from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.auth import create_access_token
from app.database import Base, get_db
from app.models import User
from app.routes import router


class AccountAccessTest(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine(
            "sqlite://",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        Base.metadata.create_all(self.engine)
        with Session(self.engine) as session:
            session.add_all(
                [
                    User(id=1, email="first@example.test", display_name="Premier compte"),
                    User(id=2, email="second@example.test", display_name="Second compte"),
                ]
            )
            session.commit()

        def test_db():
            with Session(self.engine) as session:
                yield session

        app = FastAPI()
        app.include_router(router)
        app.dependency_overrides[get_db] = test_db
        self.client = TestClient(app)
        self.addCleanup(self.engine.dispose)
        self.addCleanup(self.client.close)

    def test_both_accounts_can_read_their_own_progress(self):
        for user_id in (1, 2):
            response = self.client.get(
                f"/api/v1/users/{user_id}/progress",
                headers={"Authorization": f"Bearer {create_access_token(user_id)}"},
            )
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.json(), [])

    def test_private_routes_require_a_valid_session_for_the_same_account(self):
        routes = [
            ("GET", "/api/v1/users/2/progress", None),
            ("GET", "/api/v1/users/2/badges", None),
            ("GET", "/api/v1/users/2/dashboard", None),
            ("POST", "/api/v1/users/2/modules/1/quiz/submit", {"answers": {}}),
            ("PUT", "/api/v1/users/2/progress/1", {"status": "in_progress", "progress_percent": 10}),
            ("POST", "/api/v1/labs/1/flags", {"flag": "training", "user_id": 2}),
        ]
        for method, path, body in routes:
            with self.subTest(path=path):
                self.assertEqual(self.client.request(method, path, json=body).status_code, 401)
                other_account = {"Authorization": f"Bearer {create_access_token(1)}"}
                self.assertEqual(
                    self.client.request(method, path, json=body, headers=other_account).status_code,
                    403,
                )

    def test_invalid_token_returns_a_bearer_challenge(self):
        response = self.client.get(
            "/api/v1/users/1/progress", headers={"Authorization": "Bearer invalid"}
        )
        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.headers["WWW-Authenticate"], "Bearer")

    def test_catalogues_et_cours_require_a_member(self):
        member = {"Authorization": f"Bearer {create_access_token(1)}"}
        for route, member_status in (
            ("/paths", 200), ("/commands", 200), ("/labs", 200),
            ("/labs/987", 404), ("/modules/987", 404), ("/modules/987/quiz", 404),
        ):
            with self.subTest(route=route):
                path = "/api/v1" + route
                self.assertEqual(self.client.get(path).status_code, 401)
                self.assertEqual(self.client.get(path, headers=member).status_code, member_status)
