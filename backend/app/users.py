import os
from datetime import datetime, timezone
from functools import lru_cache
from hashlib import sha256
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Response
from fastapi.security import HTTPAuthorizationCredentials
from pydantic import BaseModel
from pymongo import MongoClient, ReturnDocument
from pymongo.collection import Collection
from pymongo.errors import PyMongoError

from .auth import Auth0Identity, bearer_token, read_account_email, verify_identity

router = APIRouter(prefix="/api/users", tags=["Users"])
no_store = {"Cache-Control": "no-store"}


class User(BaseModel):
    id: str
    createdAt: datetime
    isAdmin: Literal[True] | None = None


@lru_cache(maxsize=1)
def mongo_client(uri: str) -> MongoClient:
    return MongoClient(uri, connect=False, tz_aware=True, serverSelectionTimeoutMS=5000)


def project_database():
    uri = os.environ.get("PROJECT_MONGO_URI", "mongodb://127.0.0.1:27017")
    database = os.environ.get("PROJECT_DB_NAME", "taxonomy_explorer")
    return mongo_client(uri)[database]


def user_collection() -> Collection:
    return project_database()["users"]


def user_id(identity: Auth0Identity) -> str:
    return sha256(f"{identity.issuer}\0{identity.subject}".encode()).hexdigest()


def admin_subjects() -> set[str]:
    return {subject.strip() for subject in os.environ.get("AUTH0_ADMIN_SUBJECTS", "").split(",") if subject.strip()}


def revoked_user() -> HTTPException:
    return HTTPException(403, "Your access to this tool has been revoked.", headers=no_store)


def active_identity(
    identity: Annotated[Auth0Identity, Depends(verify_identity)],
    users: Annotated[Collection, Depends(user_collection)],
) -> Auth0Identity:
    try:
        account = users.find_one({"_id": user_id(identity), "revokedAt": {"$exists": True}}, {"_id": 1})
    except PyMongoError as error:
        raise HTTPException(503, "The user database is unavailable.") from error
    if account is not None:
        raise revoked_user()
    return identity


def get_or_create_user(identity: Auth0Identity, users: Collection, email: str | None) -> User:
    profile = {
        "issuer": identity.issuer,
        "subject": identity.subject,
        "createdAt": datetime.now(timezone.utc),
    }
    if email:
        profile["email"] = email
    account_key = {"_id": user_id(identity)}
    try:
        document = users.find_one_and_update(
            account_key,
            {"$setOnInsert": profile},
            upsert=True,
            return_document=ReturnDocument.AFTER,
        )
        if "deletedAt" in document:
            raise HTTPException(403, "Your Project Explorer account was deleted.", headers=no_store)
        if "revokedAt" in document:
            raise revoked_user()
        if email and document.get("email") != email:
            # A sign-in in another tab must not restore a deleted profile.
            result = users.update_one({**account_key, "revokedAt": {"$exists": False}}, {"$set": {"email": email}})
            if not result.matched_count:
                raise revoked_user()
    except PyMongoError as error:
        raise HTTPException(status_code=503, detail="The user database is unavailable.") from error

    return User(id=document["_id"], createdAt=document["createdAt"],
                isAdmin=True if identity.subject in admin_subjects() else None)


@router.put("/me", response_model=User, response_model_exclude_none=True)
def provision_current_user(
    response: Response,
    identity: Annotated[Auth0Identity, Depends(verify_identity)],
    credentials: Annotated[HTTPAuthorizationCredentials, Depends(bearer_token)],
    users: Annotated[Collection, Depends(user_collection)],
) -> User:
    response.headers.update(no_store)
    email = read_account_email(identity, credentials.credentials)
    return get_or_create_user(identity, users, email)


@router.delete("/me", status_code=204)
def delete_current_user(
    identity: Annotated[Auth0Identity, Depends(verify_identity)],
    users: Annotated[Collection, Depends(user_collection)],
) -> Response:
    now = datetime.now(timezone.utc)
    try:
        # Keep the account key and access marker to block existing tokens and viewing links.
        users.update_one(
            {"_id": user_id(identity), "deletedAt": {"$exists": False}},
            {"$set": {"revokedAt": now, "deletedAt": now},
             "$unset": {"subject": "", "email": "", "username": "", "revokedBy": ""}},
        )
    except PyMongoError as error:
        raise HTTPException(503, "The user database is unavailable.", headers=no_store) from error
    return Response(status_code=204, headers=no_store)
