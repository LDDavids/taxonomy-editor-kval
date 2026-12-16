import unittest

from httpx import ASGITransport, AsyncClient

from app.main import app
from app.projects import publication_project


class ProjectsTest(unittest.IsolatedAsyncioTestCase):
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
