export const teamProject = {
  columns: [
    { id: "team", label: "Team", items: [
      { id: "member-anna", label: "Anna" },
      { id: "member-mark", label: "Mark" }
    ] },
    { id: "activities", label: "Activities", items: [
      { id: "activity-orienteering", label: "Orienteering" },
      { id: "activity-night-hike", label: "Night hike" }
    ] },
    { id: "equipment", label: "Equipment", items: [
      { id: "gear-compass", label: "Compass" },
      { id: "gear-headlamp", label: "Headlamp" }
    ] }
  ],
  links: [
    ["member-anna", "activity-orienteering"],
    ["member-anna", "activity-night-hike"],
    ["member-mark", "activity-orienteering"],
    ["activity-orienteering", "gear-compass"],
    ["activity-night-hike", "gear-compass"],
    ["activity-night-hike", "gear-headlamp"]
  ]
};

const publicationColumns = [
  { id: "requirements", label: "Requirements", titleField: "Apraksts" },
  { id: "taxonomy", label: "Problem Features", titleField: "Nosaukums" },
  { id: "papers", label: "Publications", titleField: "Nosaukums" },
  { id: "methods", label: "Solution Features", titleField: "Nosaukums" }
];

const publicationLinks = [
  { collection: "paperTax", from: ["papers", "PaperID"], to: ["taxonomy", "TaxID"] },
  { collection: "paperMethod", from: ["papers", "PaperID"], to: ["methods", "MethodID"] },
  { collection: "reqTax", from: ["requirements", "ReqID"], to: ["taxonomy", "TaxID"] }
];

const itemId = (columnId, id) => `${columnId}:${id}`;

export function toPublicationProject(data) {
  const columns = publicationColumns.map(({ id, label, titleField }) => ({
    id,
    label,
    items: (data[id] ?? []).map(row => ({
      id: itemId(id, row.ID),
      label: [row.Kods, row[titleField]].filter(Boolean).join(" · ") || String(row.ID)
    }))
  }));
  const links = publicationLinks.flatMap(({ collection, from, to }) =>
    (data[collection] ?? []).map(row => [itemId(from[0], row[from[1]]), itemId(to[0], row[to[1]])])
  );
  return { columns, links };
}
