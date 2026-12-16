import asyncio
import os
import unittest
from copy import deepcopy
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
from unittest.mock import patch
from uuid import uuid4

import jwt
from cryptography.hazmat.primitives.asymmetric import rsa
from httpx import ASGITransport, AsyncClient

from app.main import app
from app.projects import team_project
from app.users import project_database


@unittest.skipUnless(os.environ.get("TEST_PROJECT_MONGO_URI"), "Requires MongoDB")
class ProjectOwnershipTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        settings = patch.dict(os.environ, {
            "AUTH0_DOMAIN": "example.eu.auth0.com",
            "AUTH0_CLIENT_ID": "project-explorer-spa",
            "AUTH0_AUDIENCE": "https://project-explorer.example/api",
            "PROJECT_MONGO_URI": os.environ["TEST_PROJECT_MONGO_URI"],
            "PROJECT_DB_NAME": f"taxonomy_test_{uuid4().hex}",
        })
        settings.start()
        self.addCleanup(settings.stop)
        database = project_database()
        self.addCleanup(database.client.drop_database, database.name)
        self.database = database

        key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
        signing_keys = patch("app.auth.signing_keys", return_value=SimpleNamespace(
            get_signing_key_from_jwt=lambda _token: SimpleNamespace(key=key.public_key())
        ))
        signing_keys.start()
        self.addCleanup(signing_keys.stop)

        def headers(subject):
            token = jwt.encode({
                "iss": "https://" + os.environ["AUTH0_DOMAIN"] + "/",
                "aud": os.environ["AUTH0_AUDIENCE"],
                "azp": os.environ["AUTH0_CLIENT_ID"],
                "sub": subject,
                "exp": datetime.now(timezone.utc) + timedelta(minutes=5),
            }, key, algorithm="RS256")
            return {"Authorization": f"Bearer {token}"}

        self.owner = headers("auth0|owner")
        self.other = headers("auth0|other")
        self.client = AsyncClient(transport=ASGITransport(app=app), base_url="http://test")
        self.addAsyncCleanup(self.client.aclose)
        self.content = team_project().model_dump(mode="json", exclude={"id"})
        self.creation = {"requestId": str(uuid4()), "content": self.content}

    async def test_only_the_owner_can_list_read_or_update_a_private_project(self):
        created = await self.client.post("/api/projects", headers=self.owner, json=self.creation)
        self.assertEqual(created.status_code, 201, created.text)
        saved = created.json()
        self.assertEqual(set(saved), {"id", "revision", "content"})
        self.assertEqual(created.headers["cache-control"], "no-store")
        route = f"/api/projects/{saved['id']}"
        owner_account = await self.client.put("/api/users/me", headers=self.owner)
        doc = self.database.projects.find_one()
        self.assertEqual(doc["ownerId"], owner_account.json()["id"])

        self.assertEqual((await self.client.get("/api/projects")).status_code, 401)
        self.assertEqual((await self.client.post("/api/projects", json=self.creation)).status_code, 401)
        self.assertEqual((await self.client.get(route)).status_code, 401)
        self.assertEqual((await self.client.get("/api/projects", headers=self.other)).json(), [])
        self.assertEqual((await self.client.get(route, headers=self.other)).status_code, 404)

        edited = deepcopy(self.content)
        edited["name"] = "Owner update"
        edited["items"][0]["values"] = {"score": 2.5}
        edited["columns"][0]["fields"] = [{"id": "score", "label": "Score", "type": "number"}]
        update = {"revision": saved["revision"], "content": edited}
        self.assertEqual((await self.client.put(route, json=update)).status_code, 401)
        self.assertEqual((await self.client.put(route, headers=self.other, json=update)).status_code, 404)
        injected = {**update, "ownerId": "other"}
        self.assertEqual((await self.client.put(route, headers=self.owner, json=injected)).status_code, 422)

        result = await self.client.put(route, headers=self.owner, json=update)
        self.assertEqual(result.status_code, 200, result.text)
        self.assertEqual(result.json()["revision"], 2)
        self.assertEqual(result.json()["content"]["items"][0]["values"]["score"], 2.5)
        self.assertEqual((await self.client.get(route, headers=self.owner)).json(), result.json())
        listing = await self.client.get("/api/projects", headers=self.owner)
        self.assertEqual(listing.json(), [{"id": saved["id"], "name": "Owner update"}])
        self.assertEqual(self.database.projects.find_one()["ownerId"], owner_account.json()["id"])

    async def test_retries_and_concurrent_saves_keep_the_first_write(self):
        requests = await asyncio.gather(*(
            self.client.post("/api/projects", headers=self.owner, json=self.creation) for _ in range(3)
        ))
        self.assertTrue(all(result.status_code == 201 for result in requests))
        ids = {result.json()["id"] for result in requests}
        self.assertEqual(len(ids), 1)
        route = f"/api/projects/{next(iter(ids))}"
        other_copy = await self.client.post("/api/projects", headers=self.other, json=self.creation)
        self.assertNotIn(other_copy.json()["id"], ids)

        updates = [{"revision": 1, "content": {**self.content, "name": name}} for name in ("First", "Second")]
        responses = await asyncio.gather(*(
            self.client.put(route, headers=self.owner, json=update) for update in updates
        ))
        self.assertEqual(sorted(response.status_code for response in responses), [200, 409])
        winner = next(i for i, response in enumerate(responses) if response.status_code == 200)
        retry = await self.client.put(route, headers=self.owner, json=updates[winner])
        self.assertEqual(retry.json(), responses[winner].json())
        self.assertEqual((await self.client.get(route, headers=self.owner)).json(), retry.json())

    async def test_invalid_project_content_is_rejected(self):
        invalid_link = deepcopy(self.creation)
        invalid_link["content"]["links"].append(["anna", "compass"])
        invalid_hierarchy = deepcopy(self.creation)
        invalid_hierarchy["content"]["columns"][0]["hierarchical"] = True
        invalid_hierarchy["content"]["items"][0]["parentId"] = "mark"
        invalid_hierarchy["content"]["items"][1]["parentId"] = "anna"
        for body in (invalid_link, invalid_hierarchy):
            response = await self.client.post("/api/projects", headers=self.owner, json=body)
            self.assertEqual(response.status_code, 422)
        self.assertEqual(self.database.projects.count_documents({}), 0)
