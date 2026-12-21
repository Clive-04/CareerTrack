import unittest
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

from fastapi import HTTPException, Response

from app.core.rate_limit import SlidingWindowLimiter
from app.routers import auth
from app.schemas.auth import UserLogin


def request_from(host: str):
    return SimpleNamespace(client=SimpleNamespace(host=host))


class LoginLimitTest(unittest.TestCase):
    def setUp(self):
        self.limiter = patch.object(auth, "auth_limiter", SlidingWindowLimiter())
        self.limiter.start()
        self.wrong_password = patch.object(auth, "verify_password", return_value=False)
        self.wrong_password.start()
        self.db = MagicMock()
        self.db.scalar.return_value = None

    def tearDown(self):
        patch.stopall()

    def attempt(self, host: str, email: str = "user@example.com") -> int:
        try:
            auth.login_user(UserLogin(email=email, password="wrong"), request_from(host), Response(), self.db)
        except HTTPException as error:
            return error.status_code
        return 200

    def test_changing_address_does_not_reset_the_account_limit(self):
        codes = [self.attempt(f"203.0.113.{i}") for i in range(auth.ACCOUNT_LOGIN_LIMIT + 1)]
        self.assertEqual(codes[:-1], [401] * auth.ACCOUNT_LOGIN_LIMIT)
        self.assertEqual(codes[-1], 429)

    def test_other_accounts_are_not_affected(self):
        for i in range(auth.ACCOUNT_LOGIN_LIMIT + 1):
            self.attempt(f"203.0.113.{i}")
        self.assertEqual(self.attempt("198.51.100.1", "other@example.com"), 401)


if __name__ == "__main__":
    unittest.main()
