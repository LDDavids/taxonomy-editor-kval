import re
from datetime import datetime, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Path, Query, Response
from pydantic import BaseModel
from pymongo.collection import Collection
from pymongo.errors import PyMongoError

from .auth import Auth0Identity
from .users import active_identity, admin_subjects, user_collection, user_id

router = APIRouter(prefix="/api/admin/users", tags=["User administration"])
no_store = {"Cache-Control": "no-store"}


class ManagedUser(BaseModel):
    id: str
    subject: str
    createdAt: datetime
    revoked: bool
    canRevoke: bool


def administrator(identity: Annotated[Auth0Identity, Depends(active_identity)]) -> Auth0Identity:
    if identity.subject not in admin_subjects():
        raise HTTPException(403, "Administrator access is required.", headers=no_store)
    return identity


@router.get("", response_model=list[ManagedUser])
def search_users(
    response: Response,
    admin: Annotated[Auth0Identity, Depends(administrator)],
    users: Annotated[Collection, Depends(user_collection)],
    q: Annotated[str, Query(max_length=128)] = "",
) -> list[ManagedUser]:
    criteria = {"issuer": admin.issuer}
    if term := q.strip():
        literal = {"$regex": re.escape(term), "$options": "i"}
        criteria["$or"] = [{"_id": literal}, {"subject": literal}]
    admins = admin_subjects()
    try:
        documents = users.find(criteria, {"subject": 1, "createdAt": 1, "revokedAt": 1})
        result = [
            ManagedUser(id=doc["_id"], subject=doc["subject"], createdAt=doc["createdAt"],
                        revoked="revokedAt" in doc, canRevoke=doc["subject"] not in admins and "revokedAt" not in doc)
            for doc in documents.sort([("createdAt", -1), ("_id", 1)]).limit(50)
        ]
    except PyMongoError as error:
        raise HTTPException(503, "The user database is unavailable.", headers=no_store) from error
    response.headers.update(no_store)
    return result


@router.delete("/{target_id}", status_code=204)
def revoke_access(
    target_id: Annotated[str, Path(pattern=r"^[a-f0-9]{64}$")],
    admin: Annotated[Auth0Identity, Depends(administrator)],
    users: Annotated[Collection, Depends(user_collection)],
) -> Response:
    query = {"_id": target_id, "issuer": admin.issuer}
    try:
        target = users.find_one(query, {"subject": 1})
        if target is None:
            raise HTTPException(404, "User not found.", headers=no_store)
        if target["subject"] in admin_subjects():
            raise HTTPException(409, "Access for a configured administrator cannot be revoked here.", headers=no_store)
        # Retain this marker so subsequent sign-ins cannot recreate an active account.
        users.update_one({**query, "revokedAt": {"$exists": False}},
                         {"$set": {"revokedAt": datetime.now(timezone.utc), "revokedBy": user_id(admin)}})
    except PyMongoError as error:
        raise HTTPException(503, "The user database is unavailable.", headers=no_store) from error
    return Response(status_code=204, headers=no_store)
