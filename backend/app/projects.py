from typing import Annotated, Literal

from pydantic import AnyHttpUrl, BaseModel, ConfigDict, Field, StrictFloat, StrictInt, StrictStr

Pair = tuple[str, str]
MAX_COLUMNS = 6


class ProjectField(BaseModel):
    id: str
    label: str
    type: Literal["text", "number", "date", "time", "datetime-local", "url"]


class SecondaryText(BaseModel):
    fieldIds: list[str]
    separator: str = " - "


class Column(BaseModel):
    id: str
    label: str
    fields: list[ProjectField] = Field(default_factory=list)
    secondaryFieldId: str | None = None
    secondaryText: SecondaryText | None = None
    sortable: bool = True
    hierarchical: bool = False
    groupingEnabled: bool | None = None
    width: int | None = None


class Item(BaseModel):
    model_config = ConfigDict(allow_inf_nan=False)

    id: str
    columnId: str
    label: str
    code: str | None = None
    url: AnyHttpUrl | None = None
    parentId: str | None = None
    group: str | None = None
    values: dict[str, StrictStr | StrictInt | StrictFloat] = Field(default_factory=dict)


class LinkThreshold(BaseModel):
    columns: Pair
    greenMin: Annotated[int, Field(strict=True, ge=1, le=2**53 - 1)]


class MatchOverride(BaseModel):
    sourceColumnId: str
    targetColumnId: str
    mode: Literal["OR", "AND"]


class ProjectContent(BaseModel):
    name: str
    columns: list[Column]
    items: list[Item]
    rules: list[Pair]
    links: list[Pair]
    linkThresholds: list[LinkThreshold] | None = None
    matchOverrides: list[MatchOverride] | None = None


class Project(ProjectContent):
    id: str


def team_project() -> Project:
    return Project(
        id="team", name="Team and Activities",
        columns=[Column(id=key, label=label) for key, label in
                 [("team", "Team"), ("activities", "Activities"), ("gear", "Equipment")]],
        items=[Item(id=key, columnId=column, label=label) for key, column, label in [
            ("anna", "team", "Anna"), ("mark", "team", "Mark"),
            ("orienteering", "activities", "Orienteering"), ("night", "activities", "Night hike"),
            ("compass", "gear", "Compass"), ("headlamp", "gear", "Headlamp")]],
        rules=[("team", "activities"), ("activities", "gear")],
        links=[("anna", "orienteering"), ("anna", "night"), ("mark", "orienteering"),
               ("orienteering", "compass"), ("night", "compass"), ("night", "headlamp")]
    )


def legacy_number(value: object) -> int | None:
    # Older projects can store numbers as strings. Unknown values stay blank in the explorer.
    if isinstance(value, int) and not isinstance(value, bool):
        return value
    if isinstance(value, str) and value.strip().isascii() and value.strip().isdecimal():
        return int(value)
    return None


def publication_project(data: dict) -> Project:
    # Keep the original API read-only. Prefix legacy IDs so separate collections cannot collide.
    columns = [
        Column(id="requirements", label="Requirements", width=25, groupingEnabled=True),
        Column(id="taxonomy", label="Problem Features", width=17, hierarchical=True,
               fields=[ProjectField(id="description", label="Description", type="text")]),
        Column(id="papers", label="Publications", width=41, fields=[
            ProjectField(id="authors", label="Authors", type="text"),
            ProjectField(id="year", label="Year", type="number"),
            ProjectField(id="url", label="Publication URL", type="url")]),
        Column(id="methods", label="Solution Features", width=17, hierarchical=True,
               fields=[ProjectField(id="description", label="Description", type="text")]),
    ]
    link_types = [
        ("reqTax", "requirements", "ReqID", "taxonomy", "TaxID"),
        ("paperTax", "papers", "PaperID", "taxonomy", "TaxID"),
        ("paperMethod", "papers", "PaperID", "methods", "MethodID"),
    ]
    group_names = {str(group["ID"]): group["Nosaukums"] for group in data.get("groups", [])}
    items = []
    for column in columns:
        rows = data.get(column.id, [])
        if column.id == "papers":
            rows = sorted(rows, key=lambda row: -(legacy_number(row.get("Gads")) or 0))
        else:
            rows = sorted(rows, key=lambda row: (legacy_number(row.get("SortOrder")) or 0, row.get("Kods") or ""))
        for row in rows:
            parent_id = row.get("ParentID")
            values = {}
            if column.id == "papers":
                authors = row.get("Autori")
                if authors:
                    values["authors"] = ", ".join(authors) if isinstance(authors, list) else str(authors)
                year = legacy_number(row.get("Gads"))
                if year is not None:
                    values["year"] = year
                if row.get("URL"):
                    values["url"] = row["URL"]
            elif column.hierarchical and row.get("Apraksts"):
                values["description"] = row["Apraksts"]
            items.append(Item(
                id=f"{column.id}:{row['ID']}", columnId=column.id, code=row.get("Kods") or None,
                label=row.get("Nosaukums") or row.get("Apraksts") or row.get("Kods") or str(row["ID"]),
                parentId=f"{column.id}:{parent_id}" if parent_id else None,
                group=group_names.get(str(row.get("GrupasID"))) if column.id == "requirements" else None,
                values=values
            ))
    known_ids = {item.id for item in items}
    links = []
    for collection, source, source_key, target, target_key in link_types:
        for row in data.get(collection, []):
            left = f"{source}:{row.get(source_key)}"
            right = f"{target}:{row.get(target_key)}"
            if left in known_ids and right in known_ids:
                links.append((left, right))
    return Project(
        id="publications", name="Publications", columns=columns, items=items, links=links,
        rules=[(source, target) for _, source, _, target, _ in link_types]
    )
