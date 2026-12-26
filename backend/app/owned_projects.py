from datetime import datetime, timezone
from typing import Annotated
from uuid import NAMESPACE_URL, UUID, uuid5

from bson import BSON
from bson.errors import InvalidDocument
from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, ConfigDict, Field, UUID4
from pymongo import ReturnDocument
from pymongo.collection import Collection
from pymongo.errors import DocumentTooLarge, DuplicateKeyError, PyMongoError

from .auth import Auth0Identity
from .projects import MAX_COLUMNS, ProjectContent
from .users import active_identity, project_database, user_id

router = APIRouter(prefix="/api/projects", tags=["Private projects"])


class ProjectSummary(BaseModel):
    id: str
    name: str
    updatedAt: datetime | None = None


class OwnedProject(BaseModel):
    id: str
    revision: int
    content: ProjectContent
    updatedAt: datetime | None = None


class ProjectWrite(BaseModel):
    model_config = ConfigDict(extra="forbid")
    content: ProjectContent


class CreateProject(ProjectWrite):
    requestId: UUID4


class UpdateProject(ProjectWrite):
    revision: Annotated[int, Field(ge=1, strict=True)]


def project_collection() -> Collection:
    return project_database()["projects"]


def owner_id(identity: Annotated[Auth0Identity, Depends(active_identity)]) -> str:
    return user_id(identity)


def validate_project(content: ProjectContent) -> dict:
    columns = {column.id: column for column in content.columns}
    items = {item.id: item for item in content.items}
    if not content.name.strip():
        raise HTTPException(422, "Enter a project name.")
    if len(content.columns) > MAX_COLUMNS:
        raise HTTPException(422, f"A project can have at most {MAX_COLUMNS} columns.")
    if len(columns) != len(content.columns) or len(items) != len(content.items):
        raise HTTPException(422, "Column and item IDs must be unique.")

    fields = {}
    for column in content.columns:
        fields[column.id] = {field.id: field for field in column.fields}
        if len(fields[column.id]) != len(column.fields):
            raise HTTPException(422, "Field IDs must be unique within a column.")
        secondary_ids = column.secondaryText.fieldIds if column.secondaryText else (
            [column.secondaryFieldId] if column.secondaryFieldId is not None else []
        )
        if any(field_id not in fields[column.id] for field_id in secondary_ids):
            raise HTTPException(422, "Secondary text must use a field from the same column.")
        if len(set(secondary_ids)) != len(secondary_ids):
            raise HTTPException(422, "Each secondary text field can only be used once.")

    parents = {}
    for item in content.items:
        column = columns.get(item.columnId)
        if column is None:
            raise HTTPException(422, "Every item must belong to an existing column.")
        if item.parentId:
            parent = items.get(item.parentId)
            if not column.hierarchical or parent is None or parent.columnId != item.columnId:
                raise HTTPException(422, "A parent must exist in the same nested column.")
            parents[item.id] = parent.id
        for field_id, value in item.values.items():
            field = fields[column.id].get(field_id)
            if field is None or (field.type == "number") == isinstance(value, str):
                raise HTTPException(422, "An item value does not match its field.")

    # Walk each parent chain once, even when many children share the same ancestors.
    checked = set()
    for item_id in parents:
        chain = set()
        while item_id in parents and item_id not in checked:
            if item_id in chain:
                raise HTTPException(422, "An item cannot be its own ancestor.")
            chain.add(item_id)
            item_id = parents[item_id]
        checked.update(chain)

    rules = set()
    for left, right in content.rules:
        pair = frozenset((left, right))
        if left == right or left not in columns or right not in columns or pair in rules:
            raise HTTPException(422, "Allowed links must connect two different columns once.")
        rules.add(pair)

    thresholds = set()
    for threshold in content.linkThresholds or []:
        pair = frozenset(threshold.columns)
        if pair not in rules or pair in thresholds:
            raise HTTPException(422, "A color threshold must refer to a unique allowed column pair.")
        thresholds.add(pair)

    directions = set()
    for override in content.matchOverrides or []:
        source, target = override.sourceColumnId, override.targetColumnId
        direction = (source, target)
        if source == target or source not in columns or target not in columns or direction in directions:
            raise HTTPException(422, "A match mode must connect two different columns once per direction.")
        directions.add(direction)

    links = set()
    for left, right in content.links:
        pair = frozenset((left, right))
        if left not in items or right not in items or pair in links:
            raise HTTPException(422, "Links must connect existing items once.")
        if frozenset((items[left].columnId, items[right].columnId)) not in rules:
            raise HTTPException(422, "A link uses a column pair that the project does not allow.")
        links.add(pair)

    data = content.model_dump(mode="json", exclude_none=True)
    try:
        # Leave space for project metadata within MongoDB's document limit.
        if len(BSON.encode(data)) > 15 * 1024 * 1024:
            raise HTTPException(413, "This project is too large to save.")
    except (InvalidDocument, OverflowError) as error:
        raise HTTPException(422, "A project field cannot be stored.") from error
    return data


def as_project(document: dict) -> OwnedProject:
    return OwnedProject(id=document["_id"], revision=document["revision"], content=document["content"],
                        updatedAt=document.get("updatedAt") or document.get("createdAt"))


def project_not_found() -> HTTPException:
    return HTTPException(404, "Project not found.", headers={"Cache-Control": "no-store"})


def project_summaries(projects: Collection, owner: str) -> list[ProjectSummary]:
    try:
        documents = projects.find(
            {"ownerId": owner}, {"content.name": 1, "updatedAt": 1, "createdAt": 1}
        ).sort([("updatedAt", -1), ("_id", 1)])
        result = [
            ProjectSummary(id=doc["_id"], name=doc["content"]["name"],
                           updatedAt=doc.get("updatedAt") or doc.get("createdAt"))
            for doc in documents
        ]
    except PyMongoError as error:
        raise HTTPException(503, "The project database is unavailable.") from error
    return result


@router.get("", response_model=list[ProjectSummary])
def list_owned_projects(
    response: Response,
    owner: Annotated[str, Depends(owner_id)],
    projects: Annotated[Collection, Depends(project_collection)],
) -> list[ProjectSummary]:
    response.headers["Cache-Control"] = "no-store"
    return project_summaries(projects, owner)


@router.post("", status_code=201, response_model=OwnedProject, response_model_exclude_none=True)
def create_project(
    body: CreateProject,
    response: Response,
    owner: Annotated[str, Depends(owner_id)],
    projects: Annotated[Collection, Depends(project_collection)],
) -> OwnedProject:
    content = validate_project(body.content)
    # Repeating a create request after a dropped response resolves to the same owner's project.
    project_id = str(uuid5(NAMESPACE_URL, f"taxonomy-explorer:{owner}:{body.requestId}"))
    now = datetime.now(timezone.utc)
    query = {"_id": project_id, "ownerId": owner}
    try:
        try:
            document = projects.find_one_and_update(
                query,
                {"$setOnInsert": {"content": content, "revision": 1, "schemaVersion": 1,
                                  "createdAt": now, "updatedAt": now}},
                upsert=True, return_document=ReturnDocument.AFTER,
            )
        except DuplicateKeyError:
            document = projects.find_one(query)
            if document is None:
                raise
    except DocumentTooLarge as error:
        raise HTTPException(413, "This project is too large to save.") from error
    except PyMongoError as error:
        raise HTTPException(503, "The project database is unavailable.") from error
    if document["content"] != content:
        raise HTTPException(409, "This project was already saved. Open it from My Projects before editing.")
    response.headers["Cache-Control"] = "no-store"
    return as_project(document)


@router.get("/{project_id}", response_model=OwnedProject, response_model_exclude_none=True)
def read_project(
    project_id: UUID,
    response: Response,
    owner: Annotated[str, Depends(owner_id)],
    projects: Annotated[Collection, Depends(project_collection)],
) -> OwnedProject:
    try:
        document = projects.find_one({"_id": str(project_id), "ownerId": owner})
    except PyMongoError as error:
        raise HTTPException(503, "The project database is unavailable.") from error
    if document is None:
        raise project_not_found()
    response.headers["Cache-Control"] = "no-store"
    return as_project(document)


def delete_project_for_owner(projects: Collection, owner: str, project_id: UUID) -> Response:
    try:
        result = projects.delete_one({"_id": str(project_id), "ownerId": owner})
    except PyMongoError as error:
        raise HTTPException(503, "The project database is unavailable.") from error
    if not result.deleted_count:
        raise project_not_found()
    return Response(status_code=204, headers={"Cache-Control": "no-store"})


@router.delete("/{project_id}", status_code=204)
def delete_project(
    project_id: UUID,
    owner: Annotated[str, Depends(owner_id)],
    projects: Annotated[Collection, Depends(project_collection)],
) -> Response:
    return delete_project_for_owner(projects, owner, project_id)


@router.put("/{project_id}", response_model=OwnedProject, response_model_exclude_none=True)
def update_project(
    project_id: UUID,
    body: UpdateProject,
    response: Response,
    owner: Annotated[str, Depends(owner_id)],
    projects: Annotated[Collection, Depends(project_collection)],
) -> OwnedProject:
    query = {"_id": str(project_id), "ownerId": owner}
    content = validate_project(body.content)
    try:
        # Authorization and the expected revision are checked in the same operation as the write.
        document = projects.find_one_and_update(
            {**query, "revision": body.revision},
            {"$set": {"content": content, "updatedAt": datetime.now(timezone.utc)},
             "$inc": {"revision": 1}},
            return_document=ReturnDocument.AFTER,
        )
        if document is None:
            current = projects.find_one(query)
            if current is None:
                raise project_not_found()
            if current["revision"] != body.revision + 1 or current["content"] != content:
                raise HTTPException(409, "This project changed elsewhere. Reload it before saving again.")
            # The previous save completed but the client did not receive its response.
            document = current
    except DocumentTooLarge as error:
        raise HTTPException(413, "This project is too large to save.") from error
    except PyMongoError as error:
        raise HTTPException(503, "The project database is unavailable.") from error
    response.headers["Cache-Control"] = "no-store"
    return as_project(document)
