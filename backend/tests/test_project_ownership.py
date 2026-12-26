import asyncio
import os
import unittest
from copy import deepcopy
from datetime import datetime, timedelta, timezone
from hashlib import sha256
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
            "AUTH0_ADMIN_SUBJECTS": "auth0|administrator",
            "SHARE_LINK_SECRET": "32" * 32,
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

        self.headers = headers
        self.owner = headers("auth0|owner")
        self.other = headers("auth0|other")
        self.admin = headers("auth0|administrator")
        self.emails = {
            "auth0|owner": "owner@example.com",
            "auth0|other": "other@example.com",
            "auth0|administrator": "admin@example.com",
        }
        email_lookup = patch("app.users.read_account_email", side_effect=lambda identity, _token: self.emails[identity.subject])
        email_lookup.start()
        self.addCleanup(email_lookup.stop)
        self.client = AsyncClient(transport=ASGITransport(app=app), base_url="http://test")
        self.addAsyncCleanup(self.client.aclose)
        for token in (self.owner, self.other, self.admin):
            response = await self.client.put("/api/users/me", headers=token)
            self.assertEqual(response.status_code, 200, response.text)
        self.content = team_project().model_dump(mode="json", exclude={"id"})
        self.creation = {"requestId": str(uuid4()), "content": self.content}

    async def test_administrator_can_find_users_and_revoke_access_without_deleting_projects(self):
        created = await self.client.post("/api/projects", headers=self.owner, json=self.creation)
        project = created.json()
        route = f"/api/projects/{project['id']}"
        owner = (await self.client.put("/api/users/me", headers=self.owner)).json()
        admin = (await self.client.put("/api/users/me", headers=self.admin)).json()
        self.assertIs(admin["isAdmin"], True)
        self.assertNotIn("isAdmin", owner)
        self.assertEqual((await self.client.get("/api/admin/users", headers=self.other)).status_code, 403)
        user_route = f"/api/admin/users/{owner['id']}"
        self.assertEqual((await self.client.delete(user_route, headers=self.other)).status_code, 403)
        request = await self.client.get("/api/admin/users", headers=self.admin, params={"q": "auth0|own"})
        self.assertEqual([user["id"] for user in request.json()], [owner["id"]])
        request = await self.client.get("/api/admin/users", headers=self.admin, params={"q": ".*"})
        self.assertEqual(request.json(), [])
        self.assertEqual((await self.client.get(route, headers=self.admin)).status_code, 404)
        self.assertEqual((await self.client.delete(f"/api/admin/users/{admin['id']}", headers=self.admin)).status_code, 409)

        link = await self.client.post(route + "/share", headers=self.owner)
        shared = {"projectId": project["id"], "token": link.json()["token"]}
        self.assertEqual((await self.client.post("/api/shared/resolve", json=shared)).status_code, 200)

        for _ in range(2):
            self.assertEqual((await self.client.delete(user_route, headers=self.admin)).status_code, 204)
        for method, path, body in (
            ("PUT", "/api/users/me", None),
            ("GET", "/api/projects", None),
            ("GET", route, None),
            ("PUT", route, {"revision": project["revision"], "content": self.content}),
            ("POST", "/api/projects", self.creation),
            ("POST", route + "/share", None),
        ):
            result = await self.client.request(method, path, headers=self.owner, json=body)
            self.assertEqual(result.status_code, 403, (path, result.text))
        self.assertEqual((await self.client.post("/api/shared/resolve", json=shared)).status_code, 404)
        stored = self.database.projects.find_one({"_id": project["id"]})
        self.assertEqual(stored["ownerId"], owner["id"])
        self.assertEqual(stored["content"], project["content"])
        request = await self.client.get("/api/admin/users", headers=self.admin, params={"q": owner["id"]})
        self.assertIs(request.json()[0]["revoked"], True)

    async def test_account_deletion_removes_its_profile_and_blocks_access(self):
        created = await self.client.post("/api/projects", headers=self.owner, json=self.creation)
        self.assertEqual(created.status_code, 201, created.text)
        project = created.json()
        project_route = f"/api/projects/{project['id']}"
        owner_id = self.database.projects.find_one({"_id": project["id"]})["ownerId"]
        link = await self.client.post(project_route + "/share", headers=self.owner)
        shared = {"projectId": project["id"], "token": link.json()["token"]}
        self.assertEqual((await self.client.post("/api/shared/resolve", json=shared)).status_code, 200)

        self.assertEqual((await self.client.delete("/api/users/me")).status_code, 401)
        for _ in range(2):
            deleted = await self.client.delete("/api/users/me", headers=self.owner)
            self.assertEqual(deleted.status_code, 204, deleted.text)
        self.assertEqual((await self.client.put("/api/users/me", headers=self.owner)).status_code, 403)
        self.assertEqual((await self.client.get(project_route, headers=self.owner)).status_code, 403)
        self.assertEqual((await self.client.post("/api/shared/resolve", json=shared)).status_code, 404)
        self.assertEqual((await self.client.put("/api/users/me", headers=self.other)).status_code, 200)

        account = self.database.users.find_one({"_id": owner_id})
        self.assertIn("deletedAt", account)
        self.assertNotIn("email", account)
        self.assertNotIn("subject", account)
        search = await self.client.get("/api/admin/users", headers=self.admin, params={"q": owner_id})
        self.assertTrue(search.json()[0]["deleted"])
        listed = await self.client.get(f"/api/admin/users/{owner_id}/projects", headers=self.admin)
        self.assertEqual([row["id"] for row in listed.json()], [project["id"]])

    async def test_only_the_owner_can_list_read_or_update_a_private_project(self):
        created = await self.client.post("/api/projects", headers=self.owner, json=self.creation)
        self.assertEqual(created.status_code, 201, created.text)
        saved = created.json()
        self.assertEqual(set(saved), {"id", "revision", "content", "updatedAt"})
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
        edited["items"][0]["url"] = "https://example.com/team/anna"
        edited["columns"][0]["fields"] = [{"id": "score", "label": "Score", "type": "number"}]
        edited["columns"][0]["secondaryFieldId"] = "score"
        edited["columns"][0]["sortable"] = False
        update = {"revision": saved["revision"], "content": edited}
        self.assertEqual((await self.client.put(route, json=update)).status_code, 401)
        self.assertEqual((await self.client.put(route, headers=self.other, json=update)).status_code, 404)
        injected = {**update, "ownerId": "other"}
        self.assertEqual((await self.client.put(route, headers=self.owner, json=injected)).status_code, 422)

        old_date = datetime.now(timezone.utc) - timedelta(minutes=5)
        self.database.projects.update_one({"_id": saved["id"]}, {"$set": {"updatedAt": old_date}})
        result = await self.client.put(route, headers=self.owner, json=update)
        self.assertEqual(result.status_code, 200, result.text)
        self.assertEqual(result.json()["revision"], 2)
        self.assertEqual(result.json()["content"]["items"][0]["values"]["score"], 2.5)
        self.assertEqual(result.json()["content"]["items"][0]["url"], "https://example.com/team/anna")
        self.assertEqual(result.json()["content"]["columns"][0]["secondaryFieldId"], "score")
        self.assertIs(result.json()["content"]["columns"][0]["sortable"], False)
        self.assertEqual((await self.client.get(route, headers=self.owner)).json(), result.json())
        listing = await self.client.get("/api/projects", headers=self.owner)
        self.assertEqual(listing.json(), [{
            "id": saved["id"], "name": "Owner update", "updatedAt": result.json()["updatedAt"],
        }])
        self.assertGreater(datetime.fromisoformat(listing.json()[0]["updatedAt"]), old_date)
        self.assertEqual(self.database.projects.find_one()["ownerId"], owner_account.json()["id"])

    async def test_existing_account_keeps_projects_when_its_email_is_backfilled_or_changed(self):
        project = (await self.client.post("/api/projects", headers=self.owner, json=self.creation)).json()
        route = f"/api/projects/{project['id']}"
        owner_id = self.database.projects.find_one({"_id": project["id"]})["ownerId"]
        self.database.users.update_one({"_id": owner_id}, {"$unset": {"email": ""}, "$set": {"username": "old-name"}})

        self.assertEqual((await self.client.get(route, headers=self.owner)).status_code, 200)
        profile = await self.client.put("/api/users/me", headers=self.owner)
        self.assertEqual(profile.status_code, 200, profile.text)
        self.assertEqual(profile.json()["id"], owner_id)
        self.assertEqual(self.database.users.find_one({"_id": owner_id})["email"], "owner@example.com")
        self.assertNotIn("username", profile.json())

        self.emails["auth0|owner"] = "new-address@example.com"
        changed = await self.client.put("/api/users/me", headers=self.owner)
        self.assertEqual(changed.json()["id"], owner_id)
        self.assertEqual(self.database.users.find_one({"_id": owner_id})["email"], "new-address@example.com")
        self.assertEqual((await self.client.get(route, headers=self.owner)).status_code, 200)
        self.assertEqual((await self.client.get(route, headers=self.other)).status_code, 404)

    async def test_administrator_can_find_users_by_email_and_manage_their_projects(self):
        owner = (await self.client.put("/api/users/me", headers=self.owner)).json()
        user_projects = f"/api/admin/users/{owner['id']}/projects"
        project = (await self.client.post("/api/projects", headers=self.owner, json=self.creation)).json()
        other = (await self.client.post("/api/projects", headers=self.other, json=self.creation)).json()
        project_route = f"/api/projects/{project['id']}"
        link = await self.client.post(project_route + "/share", headers=self.owner)
        shared = {"projectId": project["id"], "token": link.json()["token"]}
        self.assertEqual((await self.client.post("/api/shared/resolve", json=shared)).status_code, 200)

        search = await self.client.get("/api/admin/users", params={"q": "OWNER@EXAMPLE"}, headers=self.admin)
        self.assertEqual([(u["id"], u["email"]) for u in search.json()], [(owner["id"], "owner@example.com")])
        self.assertEqual((await self.client.get(user_projects)).status_code, 401)
        self.assertEqual((await self.client.get(user_projects, headers=self.owner)).status_code, 403)
        self.assertEqual((await self.client.delete(f"{user_projects}/{project['id']}", headers=self.other)).status_code, 403)
        listed = await self.client.get(user_projects, headers=self.admin)
        self.assertEqual(listed.headers["cache-control"], "no-store")
        self.assertEqual([row["id"] for row in listed.json()], [project["id"]])
        self.assertEqual((await self.client.delete(f"{user_projects}/{other['id']}", headers=self.admin)).status_code, 404)

        deleted = await self.client.delete(f"{user_projects}/{project['id']}", headers=self.admin)
        self.assertEqual(deleted.status_code, 204, deleted.text)
        self.assertEqual((await self.client.get(user_projects, headers=self.admin)).json(), [])
        self.assertEqual((await self.client.get(project_route, headers=self.owner)).status_code, 404)
        self.assertEqual((await self.client.post("/api/shared/resolve", json=shared)).status_code, 404)
        self.assertEqual((await self.client.get(f"/api/projects/{other['id']}", headers=self.other)).status_code, 200)

    async def test_only_the_owner_can_delete_a_project_and_its_viewing_link(self):
        project = (await self.client.post("/api/projects", headers=self.owner, json=self.creation)).json()
        route = f"/api/projects/{project['id']}"
        copy = (await self.client.post("/api/projects", headers=self.owner, json={
            "requestId": str(uuid4()), "content": {**project["content"], "name": "Team copy"},
        })).json()
        self.assertNotEqual(copy["id"], project["id"])
        self.assertEqual(copy["content"], {**project["content"], "name": "Team copy"})
        link = await self.client.post(route + "/share", headers=self.owner)
        shared = {"projectId": project["id"], "token": link.json()["token"]}
        self.assertEqual((await self.client.post("/api/shared/resolve", json=shared)).status_code, 200)

        self.assertEqual((await self.client.delete(route)).status_code, 401)
        self.assertEqual((await self.client.delete(route, headers=self.other)).status_code, 404)
        self.assertEqual((await self.client.delete(route, headers=self.admin)).status_code, 404)
        result = await self.client.delete(route, headers=self.owner)
        self.assertEqual(result.status_code, 204, result.text)
        self.assertEqual(result.content, b"")
        self.assertEqual((await self.client.get(route, headers=self.owner)).status_code, 404)
        self.assertEqual((await self.client.post("/api/shared/resolve", json=shared)).status_code, 404)
        self.assertEqual((await self.client.delete(route, headers=self.owner)).status_code, 404)

        listing = await self.client.get("/api/projects", headers=self.owner)
        self.assertEqual(listing.json(), [{"id": copy["id"], "name": "Team copy", "updatedAt": copy["updatedAt"]}])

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
        invalid_url = deepcopy(self.creation)
        invalid_url["content"]["items"][0]["url"] = "javascript:alert(1)"
        invalid_secondary = deepcopy(self.creation)
        invalid_secondary["content"]["columns"][0]["secondaryFieldId"] = "count"
        invalid_secondary["content"]["columns"][1]["fields"] = [{"id": "count", "label": "Count", "type": "number"}]
        for body in (invalid_link, invalid_hierarchy, invalid_url, invalid_secondary):
            response = await self.client.post("/api/projects", headers=self.owner, json=body)
            self.assertEqual(response.status_code, 422)
        self.assertEqual(self.database.projects.count_documents({}), 0)

    async def test_only_the_owner_can_manage_a_link_and_a_guest_can_only_read(self):
        created = await self.client.post("/api/projects", headers=self.owner, json=self.creation)
        project = created.json()
        route = f"/api/projects/{project['id']}"
        share_route = route + "/share"
        resolve_route = "/api/shared/resolve"

        for method in ("GET", "POST", "DELETE"):
            self.assertEqual((await self.client.request(method, share_route)).status_code, 401)
            self.assertEqual((await self.client.request(method, share_route, headers=self.other)).status_code, 404)
        self.assertEqual((await self.client.get(share_route, headers=self.owner)).json(), {"active": False})

        link = await self.client.post(share_route, headers=self.owner)
        self.assertEqual(link.status_code, 201)
        self.assertEqual(link.headers["cache-control"], "no-store")
        token = link.json()["token"]
        doc = self.database.projects.find_one()
        self.assertEqual(doc["shareHash"], sha256(token.encode()).hexdigest())
        self.assertNotIn(token, repr(doc))
        status = await self.client.get(share_route, headers=self.owner)
        self.assertEqual(status.json(), {"active": True, "token": token})
        self.assertEqual(status.headers["cache-control"], "no-store")
        self.assertEqual((await self.client.get(route, headers=self.owner)).json(), project)

        lookup = {"projectId": project["id"], "token": token}
        guest = await self.client.post(resolve_route, json=lookup)
        self.assertEqual(guest.status_code, 200)
        self.assertEqual(guest.headers["cache-control"], "no-store")
        self.assertEqual(guest.json(), {"id": project["id"], **project["content"]})
        self.assertEqual((await self.client.post(resolve_route, json=lookup, headers=self.other)).json(), guest.json())
        bad_request = await self.client.post(resolve_route, json={**lookup, "projectId": "invalid"})
        self.assertEqual(bad_request.status_code, 404)
        self.assertNotIn(token, bad_request.text)

        settings = {
            "linkThresholds": [{"columns": ["team", "activities"], "greenMin": 2}],
            "matchOverrides": [
                {"sourceColumnId": "team", "targetColumnId": "gear", "mode": "AND"},
                {"sourceColumnId": "gear", "targetColumnId": "team", "mode": "OR"},
            ],
        }
        edited = {"revision": project["revision"], "content": {**self.content, **settings, "name": "New title"}}
        denied = await self.client.put(route, headers={"Authorization": f"Bearer {token}"}, json=edited)
        self.assertEqual(denied.status_code, 401)
        self.assertEqual((await self.client.put(route, headers=self.other, json=edited)).status_code, 404)
        updated = await self.client.put(route, headers=self.owner, json=edited)
        self.assertEqual(updated.status_code, 200)
        saved = (await self.client.get(route, headers=self.owner)).json()["content"]
        shared = (await self.client.post(resolve_route, json=lookup)).json()
        self.assertEqual(shared["name"], "New title")
        for key, value in settings.items():
            self.assertEqual(saved[key], value)
            self.assertEqual(shared[key], value)

        renewed = await self.client.post(share_route, headers=self.owner)
        self.assertEqual(renewed.status_code, 201)
        self.assertNotEqual(renewed.json()["token"], token)
        self.assertEqual((await self.client.post(resolve_route, json=lookup)).status_code, 404)
        new_lookup = {**lookup, "token": renewed.json()["token"]}
        status = await self.client.get(share_route, headers=self.owner)
        self.assertEqual(status.json(), {"active": True, "token": new_lookup["token"]})
        self.assertEqual((await self.client.post(resolve_route, json=new_lookup)).status_code, 200)

        for _ in range(2):
            revoked = await self.client.delete(share_route, headers=self.owner)
            self.assertEqual(revoked.json(), {"active": False})
        self.assertEqual((await self.client.post(resolve_route, json=new_lookup)).status_code, 404)
        self.assertEqual((await self.client.get(share_route, headers=self.owner)).json(), {"active": False})

    async def test_hash_only_viewing_link_stays_active(self):
        created = await self.client.post("/api/projects", headers=self.owner, json=self.creation)
        project_id = created.json()["id"]
        share_route = f"/api/projects/{project_id}/share"
        with patch.dict(os.environ, {"SHARE_LINK_SECRET": ""}):
            token = (await self.client.post(share_route, headers=self.owner)).json()["token"]

        status = await self.client.get(share_route, headers=self.owner)
        self.assertEqual(status.json(), {"active": True})
        lookup = {"projectId": project_id, "token": token}
        self.assertEqual((await self.client.post("/api/shared/resolve", json=lookup)).status_code, 200)
