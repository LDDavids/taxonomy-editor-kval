/**
 * pdfPaperAssistant.js — kopīga PDF balstīta AI aizpildīšanas loģika.
 */

function setAiStatus(element, message, className = "text-muted") {
  if (!element) return;
  element.className = `small ${className}`;
  element.textContent = message;
}

function setCheckedIds(panelId, ids) {
  const selected = new Set(ids || []);
  document.querySelectorAll(`[data-panel="${panelId}"] input.link-check`).forEach(input => {
    const checked = selected.has(input.value);
    input.checked = checked;
    const item = input.closest("[data-panel]");
    if (item) item.classList.toggle("checked", checked);
  });
}

function clearAiLinkMarkers() {
  document.querySelectorAll(".ai-link-added, .ai-link-removed").forEach(item => {
    item.classList.remove("ai-link-added", "ai-link-removed");
  });
}

function markAiLinkChanges(panelId, beforeIds, afterIds) {
  const before = new Set(beforeIds || []);
  const after = new Set(afterIds || []);

  document.querySelectorAll(`[data-panel="${panelId}"] input.link-check`).forEach(input => {
    const item = input.closest("[data-panel]");
    if (!item) return;
    if (!before.has(input.value) && after.has(input.value)) item.classList.add("ai-link-added");
    if (before.has(input.value) && !after.has(input.value)) item.classList.add("ai-link-removed");
  });
}

function applyPaperSuggestion(form, suggestion, options = {}) {
  if (suggestion.Nosaukums) form.Nosaukums.value = suggestion.Nosaukums;
  if (suggestion.URL) form.URL.value = suggestion.URL;
  if (suggestion.Gads) form.Gads.value = suggestion.Gads;
  if (Array.isArray(suggestion.Autori)) form.Autori.value = authorsToInputValue(suggestion.Autori);

  clearAiLinkMarkers();
  if (Array.isArray(suggestion.taxonomyIds)) setCheckedIds("taxonomy", suggestion.taxonomyIds);
  if (Array.isArray(suggestion.methodIds)) setCheckedIds("methods", suggestion.methodIds);

  if (options.markChanges) {
    markAiLinkChanges("taxonomy", options.beforeTaxonomyIds, suggestion.taxonomyIds);
    if (Array.isArray(suggestion.methodIds)) markAiLinkChanges("methods", options.beforeMethodIds, suggestion.methodIds);
  }
}

function escapeAiHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function formatAiConfidence(value) {
  return value === null || value === undefined || Number.isNaN(Number(value))
    ? "-"
    : `${Math.round(Number(value) * 100)}%`;
}

function linkTypeLabel(item) {
  return item.linkType === "method" || item.method ? "Method" : "Taxonomy";
}

function renderPaperEvaluationRow(item) {
  const element = item.taxonomy || item.method || {};
  const code = element.Kods || item.taxonomyId || item.methodId || item.elementId || "-";
  const name = element.Nosaukums || "";
  const badgeClass = item.matches ? "text-bg-success" : "text-bg-danger";
  return `
    <tr>
      <td>
        <div class="fw-semibold">${escapeAiHtml(code)}</div>
        <div>${escapeAiHtml(name)}</div>
      </td>
      <td>
        <div class="d-flex flex-column align-items-start gap-1">
          ${item.isExistingLink ? '<span class="badge text-bg-primary">Eksistējošs</span>' : '<span class="badge text-bg-light text-dark">Kandidāts</span>'}
          <span class="badge ${badgeClass}">${item.matches ? "Atbilst" : "Neatbilst"}</span>
          <span class="small text-muted">${escapeAiHtml(formatAiConfidence(item.linkConfidence ?? item.confidence))}</span>
        </div>
      </td>
      <td>${escapeAiHtml(item.explanation || "-")}</td>
      <td>${escapeAiHtml(item.evidence || "-")}</td>
    </tr>
  `;
}

function renderPaperEvaluationTable(rows) {
  return `
    <div class="table-responsive ai-taxonomy-results">
      <table class="table table-sm align-middle mb-0">
        <thead>
          <tr>
            <th>Saite</th>
            <th>Status</th>
            <th>Skaidrojums</th>
            <th>Pamatojums</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map(renderPaperEvaluationRow).join("")}
        </tbody>
      </table>
    </div>
  `;
}

function renderPaperEvaluationDetails(title, rows) {
  if (!rows.length) return "";
  return `
    <details class="ai-link-result-details mb-2" open>
      <summary>${escapeAiHtml(title)} <span class="text-muted">(${rows.length})</span></summary>
      ${renderPaperEvaluationTable(rows)}
    </details>
  `;
}

function renderPaperTaxonomyEvaluations(container, evaluations = []) {
  if (!container) return;
  if (!evaluations.length) {
    container.innerHTML = '<p class="text-muted small mb-0">AI neatgrieza saišu kandidātus.</p>';
    return;
  }

  const sorted = evaluations.slice().sort((a, b) => {
    const typeOrder = { Taxonomy: 0, Method: 1 };
    const typeCompare = typeOrder[linkTypeLabel(a)] - typeOrder[linkTypeLabel(b)];
    if (typeCompare) return typeCompare;
    if (Boolean(a.isExistingLink) !== Boolean(b.isExistingLink)) return a.isExistingLink ? -1 : 1;
    const aElement = a.taxonomy || a.method || {};
    const bElement = b.taxonomy || b.method || {};
    return String(aElement.Kods || "").localeCompare(String(bElement.Kods || ""), undefined, { numeric: true });
  });
  const taxonomyRows = sorted.filter(item => linkTypeLabel(item) === "Taxonomy");
  const methodRows = sorted.filter(item => linkTypeLabel(item) === "Method");

  container.innerHTML = `
    <div class="ai-link-result-groups">
      ${renderPaperEvaluationDetails("Taxonomy elements", taxonomyRows)}
      ${renderPaperEvaluationDetails("Method elements", methodRows)}
    </div>
  `;
}

function getPanelItems(panelId) {
  if (panelId === "methods" && typeof getAllMethods === "function") return getAllMethods();
  if (panelId === "taxonomy" && typeof getAllTaxonomy === "function") return getAllTaxonomy();
  return [];
}

function isLeafPanelItem(panelId, id) {
  const items = getPanelItems(panelId);
  const parentIds = new Set(items.map(item => item.ParentID).filter(Boolean).map(String));
  return !parentIds.has(String(id));
}

function initPaperPdfAiTool({ formId, buttonId, modeName = "aiLinkMode", statusId, fileInputId, resultsId = "", includeExistingLinks = false, markChanges = false }) {
  const form = document.getElementById(formId);
  const button = document.getElementById(buttonId);
  const status = document.getElementById(statusId);
  const fileInput = document.getElementById(fileInputId);
  const results = resultsId ? document.getElementById(resultsId) : null;
  const modeDescription = form?.querySelector?.(".ai-link-mode-description");
  let selectedSingleLink = null;

  if (!form || !button || !status || !fileInput) return;

  function getMode() {
    return form.querySelector(`input[name="${modeName}"]:checked`)?.value || "all";
  }

  function clearSingleLinkSelection() {
    form.querySelectorAll(".ai-single-link-selected").forEach(item => item.classList.remove("ai-single-link-selected"));
    selectedSingleLink = null;
  }

  function selectSingleLinkItem(item) {
    const panelId = item.dataset.panel;
    const input = item.querySelector("input.link-check");
    if (!input || !["taxonomy", "methods"].includes(panelId)) return;
    if (!isLeafPanelItem(panelId, input.value)) {
      setAiStatus(status, "Izvēlies bērna elementu. Vecāku elementus LLM salīdzināšanai neizmanto.", "text-danger");
      return;
    }

    clearSingleLinkSelection();
    item.classList.add("ai-single-link-selected");
    selectedSingleLink = {
      panelId,
      linkType: panelId === "methods" ? "method" : "taxonomy",
      elementId: input.value
    };
    const element = getPanelItems(panelId).find(candidate => String(candidate.ID) === String(input.value));
    const label = [element?.Kods, element?.Nosaukums].filter(Boolean).join(" - ") || input.value;
    setAiStatus(status, `Izvēlēta viena pārbaudāmā saite: ${label}.`, "text-muted");
  }

  function setModeUi() {
    const singleMode = getMode() === "single";
    button.textContent = singleMode ? "Pārbaudīt izvēlēto saiti" : "Pārbaudīt visas saites";
    if (modeDescription) {
      modeDescription.textContent = singleMode
        ? "Atzīmē vienu taksonomijas vai metodes elementu saišu paneļos, ko vēlies pārbaudīt."
        : "AI pārbaudīs visas iespējamās taxonomy un method saites un atjaunos atzīmētās saites.";
    }
  }

  form.addEventListener("click", event => {
    if (getMode() !== "single") return;
    const item = event.target.closest?.('[data-panel="taxonomy"], [data-panel="methods"]');
    if (!item || !form.contains(item)) return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    selectSingleLinkItem(item);
  }, true);

  form.querySelectorAll(`input[name="${modeName}"]`).forEach(input => {
    input.addEventListener("change", () => {
      clearSingleLinkSelection();
      setModeUi();
      
    });
  });
  setModeUi();

  button.addEventListener("click", async function () {
    const title = form.Nosaukums.value.trim();
    const url = form.URL.value.trim();
    const pdf = fileInput.files[0];

    if (!pdf) {
      setAiStatus(status, "Vispirms pievieno raksta PDF failu.", "text-danger");
      fileInput.focus();
      return;
    }
    if (pdf.type && pdf.type !== "application/pdf") {
      setAiStatus(status, "Var pievienot tikai PDF failu.", "text-danger");
      return;
    }
    if (pdf.size > 20 * 1024 * 1024) {
      setAiStatus(status, "PDF fails ir par lielu. Maksimālais izmērs ir 20 MB.", "text-danger");
      return;
    }

    if (getMode() === "single") {
      if (!title) {
        setAiStatus(status, "Ievadi raksta nosaukumu pirms saites pārbaudes.", "text-danger");
        form.Nosaukums.focus();
        return;
      }
      if (!selectedSingleLink) {
        setAiStatus(status, "Klikšķini uz vienas taxonomy vai method saites paneļos, ko pārbaudīt.", "text-danger");
        return;
      }

      button.disabled = true;
      if (results) results.innerHTML = "";
      setAiStatus(status, "AI pārbauda izvēlēto saiti pret PDF...", "text-muted");

      try {
        const evaluation = await evaluateDraftPaperLinkFromPdf({
          title,
          linkType: selectedSingleLink.linkType,
          elementId: selectedSingleLink.elementId,
          pdf,
          isExistingLink: getChecked(selectedSingleLink.panelId).includes(selectedSingleLink.elementId)
        });
        renderPaperTaxonomyEvaluations(results, [{
          linkType: evaluation.linkType,
          elementId: evaluation.elementId,
          taxonomyId: evaluation.taxonomyId,
          methodId: evaluation.methodId,
          taxonomy: evaluation.taxonomy,
          method: evaluation.method,
          isExistingLink: evaluation.isExistingLink,
          matches: evaluation.matches,
          linkConfidence: evaluation.linkConfidence,
          confidence: evaluation.confidence,
          explanation: evaluation.explanation,
          evidence: evaluation.evidence
        }]);
        setAiStatus(status, "AI pārbaudīja izvēlēto saiti. Skaties skaidrojumu zem pogas.", evaluation.matches ? "text-success" : "text-warning");
      } catch (err) {
        setAiStatus(status, err.message, "text-danger");
      } finally {
        button.disabled = false;
      }
      return;
    }

    button.disabled = true;
    if (results) results.innerHTML = "";
    setAiStatus(status, "AI nolasa PDF, aizpilda raksta datus un izvērtē taxonomy un method saites...", "text-muted");

    try {
      const beforeTaxonomyIds = includeExistingLinks ? getChecked("taxonomy") : [];
      const beforeMethodIds = includeExistingLinks ? getChecked("methods") : [];
      const suggestion = await suggestPaperWithTaxonomyLinksFromPdf({
        title,
        url,
        pdf,
        existingTaxonomyIds: beforeTaxonomyIds,
        existingMethodIds: beforeMethodIds
      });
      if (suggestion.found === false) {
        setAiStatus(status, suggestion.notes || "Raksts ar tieši šādu nosaukumu netika atrasts.", "text-danger");
        renderPaperTaxonomyEvaluations(results, suggestion.linkEvaluations || suggestion.taxonomyEvaluations || []);
        return;
      }

      applyPaperSuggestion(form, suggestion, {
        markChanges,
        beforeTaxonomyIds,
        beforeMethodIds
      });
      clearSingleLinkSelection();
      renderPaperTaxonomyEvaluations(results, suggestion.linkEvaluations || suggestion.taxonomyEvaluations || []);

      setAiStatus(status, "", "text-muted");
    } catch (err) {
      setAiStatus(status, err.message, "text-danger");
    } finally {
      button.disabled = false;
    }
  });
}
