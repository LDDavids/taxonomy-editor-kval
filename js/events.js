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

    if (action === "add-requirement") {
      window.location.href = `../Requirements/create.html?groupId=${encodeURIComponent(id)}`;
      return;
    }

    if (action === "add-child" || action === "edit") {
      navigateToView(type, action, id);
      return;
    }
 
    if (action === "delete") {
      const labels = {
        taxonomy:    "taxonomy elementu un visus tā pēcnācējus",
        method:      "metodi un visus tās pēcnācējus",
        paper:       "rakstu",
        requirement: "prasību",
        group:       "grupu (prasības netiek dzēstas)"
      };
      if (!window.confirm(`Dzēst ${labels[type] || id} '${id}'?`)) return;
 
      const actions = {
        method:      { fn: deleteMethod,       clear: selected.methods },
        taxonomy:    { fn: deleteTaxonomyItem, clear: selected.taxonomy },
        paper:       { fn: deletePaper,        clear: selected.papers },
        requirement: { fn: deleteRequirement,  clear: selected.requirements },
        group:       { fn: deleteGroup,        clear: null }
      };
 
      const { fn: deleteFn, clear: clearSet } = actions[type] || {};
      if (!deleteFn) return;
 
      deleteFn(id)
        .then(() => {
          if (clearSet) clearSet.clear();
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

// index.html ielādēšanas laikā iestata notikumu apstrādātājus un sākotnējo skatu
$(function () {
    initData()
      .then(() => {
        $("#loadingIndicator").hide();
        filterMode  = $("#filterMode input[name='mode']:checked").val()    || filterMode;
        displayMode = $("#displayMode input[name='display']:checked").val() || displayMode;
        editMode    = $("#editMode input[name='edit']:checked").val()       || editMode;
        syncEditModeButtons();
        updateView();
      })
      .catch(err => {
        $("#loadingIndicator").text("Kļūda ielādējot datus: " + err.message).addClass("text-danger");
        console.error("initData failed:", err);
      });
  });



// ── Navigācija uz CRUD skatiem ────────────────────────────────────────────────
function getViewDirectory(type) {
  const map = {
    taxonomy:    "Taxonomy",
    requirement: "Requirements",
    paper:       "Papers",
    method:      "Methods",
    group:       "Groups"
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
