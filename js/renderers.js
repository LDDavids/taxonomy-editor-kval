/**
 * renderers.js — DOM renderēšanas funkcijas.
 *
 * Atbild par katra paneļa (requirements, taxonomy, papers, methods)
 * satura ģenerēšanu un ievietošanu lapā. Katrs renderētājs saņem
 * aktīvo elementu kopu un karogi, kas nosaka vai panelis ir
 * "avota" panelis (vienmēr rāda visu) vai "atkarīgais" panelis
 * (piemēro highlight/filter režīmu).
 */

/**
 * Rekursīvi renderē taxonomy koka mezglus (izslēdzot solution methods)
 * sākot no dotā vecāka. Pievieno elementus #taxonomy konteineram.
 *
 * @param {string|null} parent   - Vecāka taxonomy ID (null = sakne)
 * @param {number}      level    - Dziļums kokā (atkāpes aprēķinam)
 * @param {Set}         activeIds - Aktīvo (izvēlēto) taxonomy ID kopa
 * @param {boolean}     hasSel   - Vai ir aktīva kāda izvēle
 * @param {boolean}     isSourcePanel - Ja true, šis ir izvēlētais panelis
 */
function renderTaxonomyNode(parent, level, activeIds, hasSel, isSourcePanel, taxonomy = getAllTaxonomy()) {
  taxonomy
    .filter(t => t.parent === parent && !isSolutionMethodId(t.id))
    .forEach(t => {
      const isActive = activeIds.has(t.id);
      // filter režīmā neaktīvos paslēpj (bet ne izvēlētajā panelī)
      if (!isSourcePanel && displayMode === "filter" && hasSel && !isActive) {
        renderTaxonomyNode(t.id, level + 1, activeIds, hasSel, isSourcePanel, taxonomy);
        return;
      }
      const activeClass = isActive ? "active" : "";
      const dimmedClass = (!isSourcePanel && displayMode === "highlight" && hasSel && !isActive) ? "dimmed" : "";
      $("#taxonomy").append(`
        <div
             class="taxonomy-item ${activeClass} ${dimmedClass} t-level-${level}"
             data-id="${t.id}">
          <span class="item-label">${t.id} ${t.label}</span>
          ${renderItemActions("taxonomy", t.id, t.parent !== null)}
        </div>
      `);
      renderTaxonomyNode(t.id, level + 1, activeIds, hasSel, isSourcePanel, taxonomy);
    });
}

/**
 * Rekursīvi renderē solution methods koka mezglus (tikai SM apakškoks)
 * sākot no dotā vecāka. Pievieno elementus #methods konteineram.
 *
 * @param {string|null} parent   - Vecāka taxonomy ID (parasti "SM" vai null)
 * @param {number}      level    - Dziļums kokā
 * @param {Set}         activeIds - Aktīvo method ID kopa
 * @param {boolean}     hasSel   - Vai ir aktīva kāda izvēle
 * @param {boolean}     isSourcePanel - Ja true, šis ir izvēlētais panelis
 */
function renderMethodsNode(parent, level, activeIds, hasSel, isSourcePanel, taxonomy = getAllTaxonomy()) {
  taxonomy
    .filter(t => t.parent === parent && isSolutionMethodId(t.id))
    .forEach(t => {
      const isActive = activeIds.has(t.id);
      if (!isSourcePanel && displayMode === "filter" && hasSel && !isActive) {
        renderMethodsNode(t.id, level + 1, activeIds, hasSel, isSourcePanel, taxonomy);
        return;
      }
      const activeClass = isActive ? "active" : "";
      const dimmedClass = (!isSourcePanel && displayMode === "highlight" && hasSel && !isActive) ? "dimmed" : "";
      $("#methods").append(`
        <div
             class="method-item ${activeClass} ${dimmedClass} t-level-${level}"
             data-id="${t.id}">
          <span class="item-label">${t.id} ${t.label}</span>
          ${renderItemActions("method", t.id, t.parent !== null)}
        </div>
      `);
      renderMethodsNode(t.id, level + 1, activeIds, hasSel, isSourcePanel, taxonomy);
    });
}

function renderItemActions(type, id, canAddChild) {
  if (editMode !== "enable") return "";
  let buttons = "";

  if (canAddChild) {
    buttons += `
      <button type="button" class="item-action" data-action="add-child" data-type="${type}" data-id="${id}" title="Add child">
        <img src="../../icons/plus.svg" alt="Add" class="add-icon">
      </button>
    `;
  }

  buttons += `
    <button type="button" class="item-action" data-action="edit" data-type="${type}" data-id="${id}" title="Edit">
      <img src="../../icons/edit.svg" alt="Edit" class="edit-icon">
    </button>
    <button type="button" class="item-action" data-action="delete" data-type="${type}" data-id="${id}" title="Delete">
      <img src="../../icons/cross.svg" alt="Delete" class="delete-icon">
    </button>
  `;

  return `<span class="item-actions">${buttons}</span>`;
}

/**
 * Renderē requirements sarakstu ar grupu virsrakstiem.
 * Grupē pēc r.group lauka (vai ID prefiksa, ja group nav norādīts).
 * Piemēro highlight/filter loģiku, ja activeReqIds !== null.
 *
 * @param {Set|null} activeReqIds - Aktīvo requirement ID kopa vai null (nav filtra)
 * @param {boolean}  isSourcePanel - Ja true, vienmēr rāda visus
 */
function renderRequirements(activeReqIds, isSourcePanel) {
  const container = $("#requirements");
  container.empty();
  const requirements = getAllRequirements();
  const requirementTaxonomyLinks = getAllRequirementTaxonomyLinks();

  const hasSel = activeReqIds !== null;

  // Sagrupē prasības pēc group lauka vai ID prefiksa
  const groups = {};
  requirements.forEach(r => {
    const g = r.group || getReqPrefix(r.id);
    if (!groups[g]) groups[g] = [];
    groups[g].push(r);
  });

  Object.entries(groups).forEach(([groupName, reqs]) => {
    // Filtrēšanas režīmā: ja neviens no grupas nav aktīvs un nav sourcePanel, izlaižam grupu
    const groupHasActive = hasSel && reqs.some(r => activeReqIds.has(r.id));
    if (!isSourcePanel && displayMode === "filter" && hasSel && !groupHasActive) return;

    // Grupas virsraksts
    container.append(`<div class="req-group-header">${groupName}</div>`);

    reqs.forEach(r => {
      const isActive = hasSel ? activeReqIds.has(r.id) : selected.requirements.has(r.id);
      const isWithoutTax = requirementTaxonomyLinks.some(rt => rt.reqId === r.id) ? "" : "withouttax";

      // Filtrēšana atsevišķa elementa līmenī
      if (!isSourcePanel && displayMode === "filter" && hasSel && !isActive) return;

      const dimmedClass = (!isSourcePanel && displayMode === "highlight" && hasSel && !isActive) ? "dimmed" : "";
      const activeClass = isActive ? "active" : "";

      container.append(`
        <div class="requirement-item ${activeClass} ${dimmedClass} ${isWithoutTax}" data-id="${r.id}">
          <span class="item-label"><strong>${r.id}</strong> <small>${r.description}</small></span>
          ${renderItemActions("requirement", r.id, false)}
        </div>
      `);
    });
  });
}

/**
 * Renderē taxonomy paneli, iztukšojot to un atkārtoti zīmējot visu koku.
 * activeElements — aktīvo taxonomy ID saraksts vai null (nav izvēles).
 *
 * @param {Array|null} activeElements - Aktīvo ID masīvs vai null
 * @param {boolean}    isSourcePanel  - Ja true, šis ir izvēlētais panelis
 */
function renderTaxonomy(activeElements, isSourcePanel) {
  $("#taxonomy").empty();
  // Tikai tieši izvēlētie elementi ir "active" — vecāki NETIEK iezīmēti
  const activeIds = new Set(activeElements || []);
  // null = nav izvēles vispār; tukšs Set = izvēle ir, bet nav atbilstību
  const hasSel = activeElements !== null;
  renderTaxonomyNode(null, 0, activeIds, hasSel, isSourcePanel || false, getAllTaxonomy());
}

/**
 * Renderē paperu sarakstu.
 * highlight režīmā rāda visus, dimming neaktīvos.
 * filter režīmā rāda tikai aktivePaperIds saturošos.
 *
 * @param {Set|null} activePaperIds - Aktīvo paperu ID kopa vai null
 * @param {boolean}  isSourcePanel  - Ja true, vienmēr rāda visus
 */
function renderPapers(activePaperIds, isSourcePanel) {
  const container = $("#papers");
  container.empty();
  const hasSel = activePaperIds !== null;
  const papers = getAllPapers();

  const list = (!isSourcePanel && displayMode === "filter" && activePaperIds)
    ? papers.filter(p => activePaperIds.has(p.id))
    : papers;

  list.forEach(p => {
    const isActive = activePaperIds ? activePaperIds.has(p.id) : selected.papers.has(p.id);
    const dimmedClass = (!isSourcePanel && displayMode === "highlight" && hasSel && !isActive) ? "dimmed" : "";
    const activeClass = isActive ? "active" : "";
    container.append(`
      <div class="paper-item ${activeClass} ${dimmedClass}" data-id="${p.id}">
        <span class="item-label">
          <small>${p.authors}</small>
          <a href="https://scholar.google.com/scholar?q=${encodeURIComponent(p.title)}" target="_blank">
            <strong>${p.title}</strong>
          </a>
          <small>(${p.year})</small>
        </span>
        ${renderItemActions("paper", p.id, false)}
      </div>
    `);
  });
}

/**
 * Renderē solution methods paneli, iztukšojot to un atkārtoti zīmējot SM koku.
 *
 * @param {Array|null} activeElements - Aktīvo method ID masīvs vai null
 * @param {boolean}    isSourcePanel  - Ja true, šis ir izvēlētais panelis
 */
function renderMethods(activeElements, isSourcePanel) {
  const container = $("#methods");
  container.empty();
  const activeIds = new Set(activeElements || []);
  // null = nav izvēles; tukšs Set = izvēle ir, bet nav atbilstību
  const hasSel = activeElements !== null;
  renderMethodsNode("SM", 0, activeIds, hasSel, isSourcePanel || false, getAllTaxonomy());
}


