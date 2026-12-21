import unittest

from fastapi import HTTPException
from httpx import ASGITransport, AsyncClient
from pydantic import ValidationError

from app.main import app
from app.owned_projects import validate_project
from app.projects import Column, LinkThreshold, ProjectContent, ProjectField, SecondaryText, publication_project, team_project


class ProjectsTest(unittest.IsolatedAsyncioTestCase):
    def test_column_pair_settings_reject_invalid_or_duplicate_references(self):
        content = team_project().model_dump(exclude={"id"})
        threshold = {"columns": ["team", "activities"], "greenMin": 2}
        override = {"sourceColumnId": "team", "targetColumnId": "gear", "mode": "OR"}
        for settings in (
            {"linkThresholds": [{**threshold, "columns": ["team", "gear"]}]},
            {"linkThresholds": [threshold, {**threshold, "columns": ["activities", "team"]}]},
            {"matchOverrides": [override, {**override, "mode": "AND"}]},
            {"matchOverrides": [{**override, "targetColumnId": "team"}]},
            {"matchOverrides": [{**override, "targetColumnId": "missing"}]},
        ):
            with self.subTest(settings=settings), self.assertRaises(HTTPException) as error:
                validate_project(ProjectContent.model_validate({**content, **settings}))
            self.assertEqual(error.exception.status_code, 422)
        for minimum in (0, 1.5, True, 2**53):
            with self.subTest(minimum=minimum), self.assertRaises(ValidationError):
                LinkThreshold.model_validate({**threshold, "greenMin": minimum})

    def test_project_column_limit_applies_to_writes(self):
        content = ProjectContent(name="Wide", columns=[Column(id=str(i), label=f"Column {i}") for i in range(6)],
                                 items=[], rules=[], links=[])
        self.assertEqual(len(validate_project(content)["columns"]), 6)
        content.columns.append(Column(id="extra", label="Extra"))
        with self.assertRaises(HTTPException) as error:
            validate_project(content)
        self.assertEqual(error.exception.status_code, 422)

    def test_secondary_text_accepts_distinct_fields_from_the_same_column(self):
        column = Column(id="activity", label="Activity", groupingEnabled=False, fields=[
            ProjectField(id="start", label="Start", type="time"), ProjectField(id="end", label="End", type="time")
        ], secondaryText=SecondaryText(fieldIds=["start", "end"], separator=" - "))
        content = ProjectContent(name="Schedule", columns=[column], items=[], rules=[], links=[])
        saved = validate_project(content)["columns"][0]
        self.assertEqual(saved["secondaryText"], {"fieldIds": ["start", "end"], "separator": " - "})
        self.assertIs(saved["groupingEnabled"], False)
        for field_ids in (["start", "unknown"], ["start", "start"]):
            with self.subTest(field_ids=field_ids), self.assertRaises(HTTPException) as error:
                content.columns[0].secondaryText = SecondaryText(fieldIds=field_ids)
                validate_project(content)
            self.assertEqual(error.exception.status_code, 422)

    async def test_examples_are_accessible(self):
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            response = await client.get("/api/examples/team")
            self.assertEqual(response.status_code, 200)
            self.assertEqual([col["label"] for col in response.json()["columns"]],
                             ["Team", "Activities", "Equipment"])
            self.assertEqual((await client.get("/api/examples/unknown")).status_code, 404)

    def test_publication_adapter_preserves_metadata_and_scopes_ids(self):
        project = publication_project({
            "taxonomy": [{"ID": "1", "Nosaukums": "Planning"},
                         {"ID": "2", "Nosaukums": "Routing", "ParentID": "1"}],
            "papers": [{"ID": "1", "Nosaukums": "Study", "Gads": 2024, "Autori": ["A"]}],
            "requirements": [{"ID": "1", "Apraksts": "A requirement", "GrupasID": "1"}],
            "groups": [{"ID": "1", "Nosaukums": "Operations"}],
            "paperTax": [{"PaperID": "1", "TaxID": "2"}, {"PaperID": "missing", "TaxID": "2"}]
        })
        by_id = {item.id: item for item in project.items}
        self.assertEqual(by_id["taxonomy:2"].parentId, "taxonomy:1")
        self.assertEqual(by_id["papers:1"].values, {"year": 2024, "authors": "A"})
        self.assertEqual(by_id["requirements:1"].group, "Operations")
        self.assertEqual(project.links, [("papers:1", "taxonomy:2")])

    def test_publications_accept_years_from_legacy_csv_imports(self):
        project = publication_project({
            "papers": [{"ID": "1", "Nosaukums": "Unknown year", "Gads": "n/a"},
                       {"ID": "2", "Nosaukums": "Known year", "Gads": "2024"}]
        })
        self.assertEqual([item.id for item in project.items], ["papers:2", "papers:1"])
        self.assertEqual(project.items[0].values["year"], 2024)
