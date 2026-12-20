import os
from datetime import datetime, timezone
from functools import lru_cache
from hashlib import sha256
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel
from pymongo import MongoClient, ReturnDocument
from pymongo.collection import Collection
from pymongo.errors import PyMongoError

from .auth import Auth0Identity, verify_identity

router = APIRouter(prefix="/api/users", tags=["Users"])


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
    return HTTPException(403, "Your access to this tool has been revoked.", headers={"Cache-Control": "no-store"})


def active_identity(
    identity: Annotated[Auth0Identity, Depends(verify_identity)],
    users: Annotated[Collection, Depends(user_collection)],
) -> Auth0Identity:
    try:
        revoked = users.find_one({"_id": user_id(identity), "revokedAt": {"$exists": True}}, {"_id": 1})
    except PyMongoError as error:
        raise HTTPException(503, "The user database is unavailable.") from error
    if revoked is not None:
        raise revoked_user()
    return identity


def get_or_create_user(identity: Auth0Identity, users: Collection) -> User:
    identity_key = user_id(identity)
    try:
        document = users.find_one_and_update(
            {"_id": identity_key},
            {"$setOnInsert": {
                "issuer": identity.issuer,
                "subject": identity.subject,
                "createdAt": datetime.now(timezone.utc),
            }},
            upsert=True,
            return_document=ReturnDocument.AFTER,
        )
    except PyMongoError as error:
        raise HTTPException(status_code=503, detail="The user database is unavailable.") from error

    if "revokedAt" in document:
        raise revoked_user()
    return User(id=document["_id"], createdAt=document["createdAt"],
                isAdmin=True if identity.subject in admin_subjects() else None)


@router.put("/me", response_model=User, response_model_exclude_none=True)
def provision_current_user(
    response: Response,
    identity: Annotated[Auth0Identity, Depends(verify_identity)],
    users: Annotated[Collection, Depends(user_collection)],
) -> User:
    response.headers["Cache-Control"] = "no-store"
    return get_or_create_user(identity, users)
