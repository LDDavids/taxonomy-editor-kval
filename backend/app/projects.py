from pathlib import Path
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


def publication_project() -> Project:
    data = Path(__file__).with_name("examples") / "publications.json"
    return Project.model_validate_json(data.read_bytes())
