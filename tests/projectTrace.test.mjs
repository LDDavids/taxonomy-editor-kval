import assert from "node:assert/strict";
import test from "node:test";
import { createProjectTrace } from "../js/projects/projectTrace.mjs";
import { teamProject, toPublicationProject } from "../js/projects/projectData.mjs";

test("activity shows its team and equipment through direct links only", () => {
  const trace = createProjectTrace(teamProject);
  assert.deepEqual(trace(["activity-orienteering"]), [
    ["activity-orienteering", "member-anna"],
    ["activity-orienteering", "member-mark"],
    ["activity-orienteering", "gear-compass"]
  ]);
});

test("a team member sees both paths to shared equipment", () => {
  const trace = createProjectTrace(teamProject);
  assert.deepEqual(trace(["member-anna"]), [
    ["member-anna", "activity-orienteering"],
    ["member-anna", "activity-orienteering", "gear-compass"],
    ["member-anna", "activity-night-hike"],
    ["member-anna", "activity-night-hike", "gear-compass"],
    ["member-anna", "activity-night-hike", "gear-headlamp"]
  ]);
});

test("multiple selections return their routes and an empty selection can clear the results", () => {
  const trace = createProjectTrace(teamProject);
  const anna = trace(["member-anna"]);
  const mark = trace(["member-mark"]);
  assert.deepEqual(trace(["member-anna", "missing", "member-mark", "member-anna"]), [...anna, ...mark]);
  assert.deepEqual(trace([]), []);
});

test("publication data keeps column identities and reconnects the existing link types", () => {
  const project = toPublicationProject({
    requirements: [{ ID: "1", Kods: "R1", Apraksts: "A sample requirement" }],
    taxonomy: [{ ID: "1", Kods: "T1", Nosaukums: "Routing" }],
    papers: [{ ID: "1", Nosaukums: "A study" }],
    methods: [{ ID: "1", Nosaukums: "A solution" }],
    reqTax: [{ ReqID: "1", TaxID: "1" }],
    paperTax: [{ PaperID: "1", TaxID: "1" }, { PaperID: "missing", TaxID: "1" }],
    paperMethod: [{ PaperID: "1", MethodID: "1" }]
  });

  assert.deepEqual(project.columns.map(column => column.id), ["requirements", "taxonomy", "papers", "methods"]);
  assert.deepEqual(project.columns.flatMap(column => column.items.map(item => item.label)), [
    "R1 · A sample requirement", "T1 · Routing", "A study", "A solution"
  ]);
  assert.deepEqual(createProjectTrace(project)(["papers:1"]), [
    ["papers:1", "taxonomy:1"],
    ["papers:1", "taxonomy:1", "requirements:1"],
    ["papers:1", "methods:1"]
  ]);
});

test("empty publication data still defines all four columns", () => {
  const project = toPublicationProject({});
  assert.equal(project.columns.length, 4);
  assert.equal(project.columns.every(column => column.items.length === 0), true);
  assert.deepEqual(project.links, []);
});
