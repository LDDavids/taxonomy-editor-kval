import os
import unittest
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
from unittest.mock import patch

import jwt
from cryptography.hazmat.primitives.asymmetric import rsa
from httpx import ASGITransport, AsyncClient, ConnectError, Request, Response

from app.main import app
from app.users import user_collection


AUTH_SETTINGS = {
    "AUTH0_DOMAIN": "example.eu.auth0.com",
    "AUTH0_CLIENT_ID": "project-explorer-spa",
    "AUTH0_AUDIENCE": "https://project-explorer.example/api",
}


class MemoryUsers:
    def __init__(self):
        self.documents = {}

    def find_one_and_update(self, query, update, *, upsert, return_document):
        assert upsert and return_document
        key = query["_id"]
        document = self.documents.setdefault(key, {"_id": key, **update["$setOnInsert"]})
        document.update(update.get("$set", {}))
        return document


class UserTests(unittest.IsolatedAsyncioTestCase):
    @classmethod
    def setUpClass(cls):
        cls.key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
        cls.other_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)

    def setUp(self):
        self.users = MemoryUsers()
        app.dependency_overrides[user_collection] = lambda: self.users
        self.addCleanup(app.dependency_overrides.pop, user_collection)
        settings = patch.dict(os.environ, AUTH_SETTINGS)
        settings.start()
        self.addCleanup(settings.stop)
        key_cache = patch("app.auth.signing_keys", return_value=SimpleNamespace(
            get_signing_key_from_jwt=lambda _token: SimpleNamespace(key=self.key.public_key())
        ))
        key_cache.start()
        self.addCleanup(key_cache.stop)
        self.profile_overrides = {}

        def user_info(url, *, headers, timeout):
            self.assertEqual(url, "https://" + AUTH_SETTINGS["AUTH0_DOMAIN"] + "/userinfo")
            token = headers["Authorization"].removeprefix("Bearer ")
            subject = jwt.decode(token, options={"verify_signature": False})["sub"]
            return Response(200, request=Request("GET", url), json={
                "sub": subject,
                "email": "alice@example.com",
                "email_verified": True,
                **self.profile_overrides,
            })

        profile = patch("app.auth.httpx.get", side_effect=user_info)
        self.profile_request = profile.start()
        self.addCleanup(profile.stop)

    def token(self, *, signing_key=None, **overrides):
        now = datetime.now(timezone.utc)
        claims = {
            "iss": "https://" + AUTH_SETTINGS["AUTH0_DOMAIN"] + "/",
            "aud": AUTH_SETTINGS["AUTH0_AUDIENCE"], "azp": AUTH_SETTINGS["AUTH0_CLIENT_ID"],
            "sub": "auth0|alice", "iat": now, "exp": now + timedelta(minutes=5)
        }
        return jwt.encode({**claims, **overrides}, signing_key or self.key, algorithm="RS256")

    async def request(self, token=None):
        headers = {"Authorization": f"Bearer {token}"} if token else {}
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            return await client.put("/api/users/me", headers=headers)

    async def test_signing_in_twice_keeps_the_same_user(self):
        first = await self.request(self.token())
        second = await self.request(self.token())
        other = await self.request(self.token(sub="google-oauth2|alice"))
        self.assertEqual(first.status_code, 200)
        self.assertEqual(first.json(), second.json())
        self.assertNotEqual(first.json()["id"], other.json()["id"])
        self.assertEqual(len(self.users.documents), 2)
        self.assertEqual(first.headers["cache-control"], "no-store")
        self.assertEqual(set(first.json()), {"id", "createdAt"})
        for document in self.users.documents.values():
            self.assertEqual(document["email"], "alice@example.com")

    async def test_unverified_or_mismatched_auth0_profiles_do_not_supply_an_email(self):
        for claims in ({"email_verified": False}, {"email": None}, {"sub": "auth0|other"}):
            with self.subTest(claims=claims):
                self.profile_overrides = claims
                response = await self.request(self.token())
                self.assertEqual(response.status_code, 200, response.text)
                self.assertNotIn("email", self.users.documents[response.json()["id"]])

    async def test_userinfo_failure_does_not_block_account_access(self):
        self.profile_request.side_effect = ConnectError("Profile unavailable")
        response = await self.request(self.token())
        self.assertEqual(response.status_code, 200, response.text)
        self.assertNotIn("email", self.users.documents[response.json()["id"]])

    async def test_tokens_for_other_clients_or_apis_cannot_create_users(self):
        tokens = {
            "missing": None,
            "audience": self.token(aud="https://another-api.example"),
            "issuer": self.token(iss="https://another-tenant.example/"),
            "application": self.token(azp="another-spa"),
            "machine": self.token(sub="app@clients"),
            "expired": self.token(exp=0),
            "signature": self.token(signing_key=self.other_key),
            "algorithm": jwt.encode({"sub": "auth0|alice"}, b"x" * 32, algorithm="HS256"),
        }
        for case, token in tokens.items():
            with self.subTest(case=case):
                response = await self.request(token)
                self.assertEqual(response.status_code, 401)
                self.assertEqual(response.headers["www-authenticate"], "Bearer")
        self.assertEqual(self.users.documents, {})
        self.profile_request.assert_not_called()

    async def test_rfc_9068_token_uses_client_id(self):
        legacy = await self.request(self.token())
        rfc = await self.request(self.token(azp=None, client_id=AUTH_SETTINGS["AUTH0_CLIENT_ID"]))
        self.assertEqual(rfc.status_code, 200)
        self.assertEqual(legacy.json(), rfc.json())

    async def test_account_accepts_a_small_clock_difference(self):
        ahead = datetime.now(timezone.utc) + timedelta(seconds=4)
        response = await self.request(self.token(iat=ahead, nbf=ahead))
        self.assertEqual(response.status_code, 200)

        far_ahead = datetime.now(timezone.utc) + timedelta(seconds=30)
        response = await self.request(self.token(iat=far_ahead))
        self.assertEqual(response.status_code, 401)

    async def test_disabled_auth_reports_missing_setup(self):
        with patch.dict(os.environ, {"AUTH0_CLIENT_ID": ""}):
            async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
                config = await client.get("/api/auth/config")
                self.assertIsNone(config.json())
            self.assertEqual((await self.request(self.token())).status_code, 503)
