import json
import os
import re
from base64 import urlsafe_b64encode
from hashlib import sha256
from hmac import compare_digest, digest
from secrets import token_urlsafe
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel
from pymongo.collection import Collection
from pymongo.errors import PyMongoError

from .owned_projects import owner_id, project_collection, project_not_found
from .projects import Project
from .users import user_collection

router = APIRouter(tags=["Project sharing"])
no_store = {"Cache-Control": "no-store"}
share_token = re.compile(r"[A-Za-z0-9_-]{43}")


class ShareStatus(BaseModel):
    active: bool
    token: str | None = None


class CreatedShare(BaseModel):
    token: str


def unavailable_link() -> HTTPException:
    return HTTPException(404, "This viewing link is invalid or has been revoked.", headers=no_store)


def database_unavailable() -> HTTPException:
    return HTTPException(503, "The project database is unavailable.", headers=no_store)


def viewing_token_hash(token: str) -> str:
    return sha256(token.encode("ascii")).hexdigest()


def derive_viewing_token(project_id: UUID, nonce: str) -> str | None:
    secret = os.environ.get("SHARE_LINK_SECRET", "").strip()
    if not secret:
        return None
    if not re.fullmatch(r"[a-fA-F0-9]{64}", secret):
        raise HTTPException(503, "Viewing link recovery is misconfigured.", headers=no_store)
    # A project-specific nonce lets the server reproduce the token without storing it in MongoDB.
    message = f"{project_id}:{nonce}".encode("ascii")
    signature = digest(bytes.fromhex(secret), message, "sha256")
    return urlsafe_b64encode(signature).decode("ascii").rstrip("=")


async def share_lookup(request: Request) -> tuple[str, str]:
    # Keep capability tokens out of validation responses and use the same error for all invalid links.
    body = await request.body()
    if len(body) > 1024:
        raise unavailable_link()
    try:
        payload = json.loads(body)
        if not isinstance(payload, dict) or not isinstance(payload.get("projectId"), str):
            raise unavailable_link()
        token = payload.get("token")
        if not isinstance(token, str) or not share_token.fullmatch(token):
            raise unavailable_link()
        return str(UUID(payload["projectId"])), viewing_token_hash(token)
    except (ValueError, RecursionError) as error:
        raise unavailable_link() from error


@router.get("/api/projects/{project_id}/share", response_model=ShareStatus, response_model_exclude_none=True)
def share_status(
    project_id: UUID,
    response: Response,
    owner: Annotated[str, Depends(owner_id)],
    projects: Annotated[Collection, Depends(project_collection)],
) -> ShareStatus:
    try:
        doc = projects.find_one({"_id": str(project_id), "ownerId": owner}, {"shareHash": 1, "shareNonce": 1})
    except PyMongoError as error:
        raise database_unavailable() from error
    if doc is None:
        raise project_not_found()
    response.headers.update(no_store)
    active_hash = doc.get("shareHash")
    nonce = doc.get("shareNonce")
    token = derive_viewing_token(project_id, nonce) if active_hash and nonce else None
    # Older links, or links made with a previous key, remain valid through the stored digest.
    if token and not compare_digest(viewing_token_hash(token), active_hash):
        token = None
    return ShareStatus(active=bool(active_hash), token=token)


@router.post("/api/projects/{project_id}/share", status_code=201, response_model=CreatedShare)
def create_share(
    project_id: UUID,
    response: Response,
    owner: Annotated[str, Depends(owner_id)],
    projects: Annotated[Collection, Depends(project_collection)],
) -> CreatedShare:
    nonce = token_urlsafe(32)
    token = derive_viewing_token(project_id, nonce)
    if token is None:
        token = token_urlsafe(32)
        update = {"$set": {"shareHash": viewing_token_hash(token)}, "$unset": {"shareNonce": ""}}
    else:
        update = {"$set": {"shareHash": viewing_token_hash(token), "shareNonce": nonce}}
    try:
        # Replacing the one stored digest invalidates the previous link in the same write.
        result = projects.update_one(
            {"_id": str(project_id), "ownerId": owner},
            update,
        )
    except PyMongoError as error:
        raise database_unavailable() from error
    if not result.matched_count:
        raise project_not_found()
    response.headers.update(no_store)
    return CreatedShare(token=token)


@router.delete("/api/projects/{project_id}/share", response_model=ShareStatus, response_model_exclude_none=True)
def revoke_share(
    project_id: UUID,
    response: Response,
    owner: Annotated[str, Depends(owner_id)],
    projects: Annotated[Collection, Depends(project_collection)],
) -> ShareStatus:
    try:
        result = projects.update_one(
            {"_id": str(project_id), "ownerId": owner}, {"$unset": {"shareHash": "", "shareNonce": ""}}
        )
    except PyMongoError as error:
        raise database_unavailable() from error
    if not result.matched_count:
        raise project_not_found()
    response.headers.update(no_store)
    return ShareStatus(active=False)


@router.post("/api/shared/resolve", response_model=Project, response_model_exclude_none=True)
def resolve_share(
    lookup: Annotated[tuple[str, str], Depends(share_lookup)],
    response: Response,
    projects: Annotated[Collection, Depends(project_collection)],
    users: Annotated[Collection, Depends(user_collection)],
) -> Project:
    project_id, token_hash = lookup
    try:
        doc = projects.find_one({"_id": project_id, "shareHash": token_hash}, {"content": 1, "ownerId": 1})
        if doc is None or users.find_one({"_id": doc["ownerId"], "revokedAt": {"$exists": True}}, {"_id": 1}):
            raise unavailable_link()
    except PyMongoError as error:
        raise database_unavailable() from error
    response.headers.update(no_store)
    return Project(id=doc["_id"], **doc["content"])
