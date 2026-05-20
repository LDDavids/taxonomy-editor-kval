/**
 * events.js — Notikumu apstrādātāji un lietotnes inicializācija.
 *
 * Reģistrē klikšķu apstrādātājus visiem interaktīvajiem elementiem
 * (paperi, prasības, taxonomy, metodes) un radiopogu apstrādātājus
 * filtra/attēlošanas režīma maiņai. Izsauc updateView() pēc katras
 * izmaiņas, lai atjauninātu visu paneļu saturu.
 */

$(function () {
  // Nolasa sākotnējo filtra un attēlošanas režīmu no HTML radiopogu stāvokļa
  filterMode = $("#filterMode input[name='mode']:checked").val() || filterMode;
  displayMode = $("#displayMode input[name='display']:checked").val() || displayMode;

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
    updateView();
  });

  // Sākotnējais skata renderējums
  updateView();
});

function getViewDirectory(type) {
  const map = {
    taxonomy: "Taxonomy",
    requirement: "Requirements",
    paper: "Papers",
    method: "Methods"
  };
  return map[type] || null;
}

function navigateToView(type, action, id) {
  const viewDir = getViewDirectory(type);
  if (!viewDir) return;

  let target;
  if (action === "add-child") {
    target = `../${viewDir}/create.html?parentId=${encodeURIComponent(id)}`;
  } else if (action === "edit") {
    target = `../${viewDir}/update.html?id=${encodeURIComponent(id)}`;
  }

  if (target) {
    window.location.href = target;
  }
}

$(document).on("click", ".item-action", function (event) {
  event.stopPropagation();
  if (editMode !== "enable") return;

  const action = $(this).data("action");
  const type = $(this).data("type");
  const id = $(this).data("id");
  if (!action || !type || !id) return;

  if (action === "add-child" || action === "edit") {
    navigateToView(type, action, id);
    return;
  }

  if (action === "delete") {
    if (!window.confirm(`Delete ${id} and its descendants?`)) return;
    deleteTaxonomyItem(id);
    selected.taxonomy.clear();
    updateView();
  }
});

/**
 * Klikšķis uz papera — pārslēdz tā izvēli.
 * Notīra pārējo kategoriju izvēli.
 */
$(document).on("click", ".paper-item", function () {
  const pid = $(this).data("id");
  selected.requirements.clear();
  selected.taxonomy.clear();
  selected.methods.clear();
  if (selected.papers.has(pid)) selected.papers.delete(pid);
  else selected.papers.add(pid);
  updateView();
});

/**
 * Klikšķis uz prasības (requirement) — pārslēdz tās izvēli.
 * Notīra pārējo kategoriju izvēli.
 */
$(document).on("click", ".requirement-item", function () {
  const rid = $(this).data("id");
  selected.papers.clear();
  selected.taxonomy.clear();
  selected.methods.clear();
  if (selected.requirements.has(rid)) selected.requirements.delete(rid);
  else selected.requirements.add(rid);
  updateView();
});

/**
 * Klikšķis uz taxonomy elementa — pārslēdz tā izvēli.
 * Notīra pārējo kategoriju izvēli.
 */
$(document).on("click", ".taxonomy-item", function () {
  const tid = $(this).data("id");
  selected.papers.clear();
  selected.requirements.clear();
  selected.methods.clear();
  if (selected.taxonomy.has(tid)) selected.taxonomy.delete(tid);
  else selected.taxonomy.add(tid);
  updateView();
});

/**
 * Klikšķis uz solution method — pārslēdz tā izvēli.
 * Notīra pārējo kategoriju izvēli.
 */
$(document).on("click", ".method-item", function () {
  const mid = $(this).data("id");
  selected.papers.clear();
  selected.requirements.clear();
  selected.taxonomy.clear();
  if (selected.methods.has(mid)) selected.methods.delete(mid);
  else selected.methods.add(mid);
  updateView();
});




