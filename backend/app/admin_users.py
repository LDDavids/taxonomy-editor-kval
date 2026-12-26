import re
from datetime import datetime, timezone
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Path, Query, Response
from pydantic import BaseModel
from pymongo.collection import Collection
from pymongo.errors import PyMongoError

from .auth import Auth0Identity
from .owned_projects import ProjectSummary, delete_project_for_owner, project_collection, project_summaries
from .users import active_identity, admin_subjects, user_collection, user_id

router = APIRouter(prefix="/api/admin/users", tags=["User administration"])
no_store = {"Cache-Control": "no-store"}


class ManagedUser(BaseModel):
    id: str
    subject: str | None = None
    email: str | None = None
    createdAt: datetime
    deleted: bool
    revoked: bool
    canRevoke: bool


def administrator(identity: Annotated[Auth0Identity, Depends(active_identity)]) -> Auth0Identity:
    if identity.subject not in admin_subjects():
        raise HTTPException(403, "Administrator access is required.", headers=no_store)
    return identity


def managed_user(
    target_id: Annotated[str, Path(pattern=r"^[a-f0-9]{64}$")],
    admin: Annotated[Auth0Identity, Depends(administrator)],
    users: Annotated[Collection, Depends(user_collection)],
) -> dict:
    try:
        target = users.find_one({"_id": target_id, "issuer": admin.issuer}, {"subject": 1})
    except PyMongoError as error:
        raise HTTPException(503, "The user database is unavailable.", headers=no_store) from error
    if target is None:
        raise HTTPException(404, "User not found.", headers=no_store)
    return target


@router.get("", response_model=list[ManagedUser])
def search_users(
    response: Response,
    admin: Annotated[Auth0Identity, Depends(administrator)],
    users: Annotated[Collection, Depends(user_collection)],
    q: Annotated[str, Query(max_length=254)] = "",
) -> list[ManagedUser]:
    criteria = {"issuer": admin.issuer}
    if term := q.strip():
        literal = {"$regex": re.escape(term), "$options": "i"}
        criteria["$or"] = [{"email": literal}, {"subject": literal}, {"_id": literal}]
    admins = admin_subjects()
    try:
        documents = users.find(criteria, {"subject": 1, "email": 1, "createdAt": 1, "revokedAt": 1, "deletedAt": 1})
        result = [
            ManagedUser(id=doc["_id"], subject=doc.get("subject"), email=doc.get("email"), createdAt=doc["createdAt"],
                        deleted="deletedAt" in doc, revoked="revokedAt" in doc,
                        canRevoke="revokedAt" not in doc and doc.get("subject") not in admins)
            for doc in documents.sort([("createdAt", -1), ("_id", 1)]).limit(50)
        ]
    except PyMongoError as error:
        raise HTTPException(503, "The user database is unavailable.", headers=no_store) from error
    response.headers.update(no_store)
    return result


@router.delete("/{target_id}", status_code=204)
def revoke_access(
    target: Annotated[dict, Depends(managed_user)],
    admin: Annotated[Auth0Identity, Depends(administrator)],
    users: Annotated[Collection, Depends(user_collection)],
) -> Response:
    if target.get("subject") in admin_subjects():
        raise HTTPException(409, "Access for a configured administrator cannot be revoked here.", headers=no_store)
    query = {"_id": target["_id"], "issuer": admin.issuer, "revokedAt": {"$exists": False}}
    try:
        # Retain this marker so subsequent sign-ins cannot recreate an active account.
        users.update_one(query, {"$set": {"revokedAt": datetime.now(timezone.utc), "revokedBy": user_id(admin)}})
    except PyMongoError as error:
        raise HTTPException(503, "The user database is unavailable.", headers=no_store) from error
    return Response(status_code=204, headers=no_store)


@router.get("/{target_id}/projects", response_model=list[ProjectSummary])
def list_user_projects(
    response: Response,
    target: Annotated[dict, Depends(managed_user)],
    projects: Annotated[Collection, Depends(project_collection)],
) -> list[ProjectSummary]:
    response.headers.update(no_store)
    return project_summaries(projects, target["_id"])


@router.delete("/{target_id}/projects/{project_id}", status_code=204)
def delete_user_project(
    project_id: UUID,
    target: Annotated[dict, Depends(managed_user)],
    projects: Annotated[Collection, Depends(project_collection)],
) -> Response:
    return delete_project_for_owner(projects, target["_id"], project_id)
