/**
 * events.js — Notikumu apstrādātāji.
 */

$(function () {

  // Filtra režīma maiņa (OR / AND)
  $("#filterMode input[name='mode']").on("change", function () {
    filterMode = $(this).val();
    updateView();
  });

  // Attēlošanas režīma maiņa (highlight / filter)
  $("#displayMode input[name='display']").on("change", function () {
    displayMode = $(this).val();
    updateView();
  });

  // Rediģēšanas režīma maiņa (disable / enable)
  $("#editMode input[name='edit']").on("change", function () {
    editMode = $(this).val();
    syncEditModeButtons();
    updateView();
  });

  // ── Rediģēšanas darbības ────────────────────────────────────────────────────
  $(document).on("click", ".item-action", function (event) {
    event.stopPropagation();
    if (editMode !== "enable") return;

    const action = $(this).data("action");
    const type   = $(this).data("type");
    const id     = $(this).data("id");
    if (!action || !type || !id) return;

    if (action === "add-child" || action === "edit") {
      navigateToView(type, action, id);
      return;
    }

    if (action === "delete") {
      if (!window.confirm(`Dzēst ${id}${type === "taxonomy" || type === "method" ? " un visus tā pēcnācējus" : ""}?`)) return;

      let deleteFn;
      let clearSet;

      // Nosaka, kuru dzēšanas funkciju un atlases kopu izmantot, pamatojoties uz tipu
      if (type === "method") {
        deleteFn = deleteMethod;
        clearSet = selected.methods;
      } else if (type === "taxonomy") {
        deleteFn = deleteTaxonomyItem;
        clearSet = selected.taxonomy;
      } else if (type === "paper") {
        deleteFn = deletePaper;
        clearSet = selected.papers;
      } else if (type === "requirement") {
        deleteFn = deleteRequirement;
        clearSet = selected.requirements;
      }

      if (!deleteFn) return;

      deleteFn(id)
        .then(() => {
          clearSet.clear();
          updateView();
        })
        .catch(err => {
          console.error("Delete failed:", err);
          window.alert("Dzēšana neizdevās: " + err.message);
        });
    }
  });

  // ── Klikšķu apstrāde uz paneļu elementiem ──────────────────────────────────
  $(document).on("click", ".paper-item", function () {
    const pid = $(this).data("id");
    selected.requirements.clear();
    selected.taxonomy.clear();
    selected.methods.clear();
    if (selected.papers.has(pid)) selected.papers.delete(pid);
    else selected.papers.add(pid);
    updateView();
  });

  $(document).on("click", ".requirement-item", function () {
    const rid = $(this).data("id");
    selected.papers.clear();
    selected.taxonomy.clear();
    selected.methods.clear();
    if (selected.requirements.has(rid)) selected.requirements.delete(rid);
    else selected.requirements.add(rid);
    updateView();
  });

  $(document).on("click", ".taxonomy-item", function () {
    const tid = $(this).data("id");
    selected.papers.clear();
    selected.requirements.clear();
    selected.methods.clear();
    if (selected.taxonomy.has(tid)) selected.taxonomy.delete(tid);
    else selected.taxonomy.add(tid);
    updateView();
  });

  $(document).on("click", ".method-item", function () {
    const mid = $(this).data("id");
    selected.papers.clear();
    selected.requirements.clear();
    selected.taxonomy.clear();
    if (selected.methods.has(mid)) selected.methods.delete(mid);
    else selected.methods.add(mid);
    updateView();
  });

});

// ── Navigācija uz CRUD skatiem ────────────────────────────────────────────────
function getViewDirectory(type) {
  const map = {
    taxonomy:    "Taxonomy",
    requirement: "Requirements",
    paper:       "Papers",
    method:      "Methods"
  };
  return map[type] || null;
}

// Navigē uz atbilstošo CRUD skatu, pamatojoties uz elementa tipu un darbību
function navigateToView(type, action, id) {
  const viewDir = getViewDirectory(type);
  if (!viewDir) return;
  let target;
  if (action === "add-child") target = `../${viewDir}/create.html?parentId=${encodeURIComponent(id)}`;
  else if (action === "edit") target = `../${viewDir}/update.html?id=${encodeURIComponent(id)}`;
  if (target) window.location.href = target;
}