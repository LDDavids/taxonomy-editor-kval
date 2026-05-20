/**
 * controllers.js — Skata kontrolieri.
 *
 * Satur augsta līmeņa funkcijas, kas nosaka, kāds saturs tiek attēlots
 * katrā panelī atkarībā no tā, kurā kategorijā ir aktīva izvēle.
 * Katrs kontrolieris aprēķina saistītos ID un izsauc atbilstošos renderētājus.
 */

/**
 * Galvenā skata atjaunināšanas funkcija.
 * Nosaka, no kuras kategorijas ir aktīva izvēle, un izsauc
 * attiecīgo updateFrom* funkciju. Ja nav nekādas izvēles — rāda visu.
 */
function updateView() {
  if (selected.papers.size > 0) return updateFromPaperSelection();
  if (selected.requirements.size > 0) return updateFromRequirementSelection();
  if (selected.taxonomy.size > 0) return updateFromTaxonomySelection();
  if (selected.methods.size > 0) return updateFromMethodSelection();
  showAllView();
}

/**
 * Rāda visu bez filtra — noklusētais stāvoklis, kad nekas nav izvēlēts.
 * Visi paneļi attēlo pilnu saturu (isSourcePanel = true).
 */
function showAllView() {
  renderRequirements(null, true);
  renderTaxonomy([], true);
  renderPapers(null, true);
  renderMethods([], true);
}

/**
 * Atjaunina skatu, kad ir izvēlēti viens vai vairāki paperi.
 * Aprēķina saistītos taxonomy, method un requirement ID no izvēlētajiem paperiem.
 * Papers panelis ir "avota" panelis — vienmēr rāda visu.
 */
function updateFromPaperSelection() {
  const taxIds = new Set();
  const methodIds = new Set();
  getAllPaperTaxonomyLinks().forEach(pt => {
    if (selected.papers.has(pt.paper_id)) {
      if (isSolutionMethodId(pt.taxonomy_id)) methodIds.add(pt.taxonomy_id);
      else taxIds.add(pt.taxonomy_id);
    }
  });
  const reqIds = getReqIdsFromTaxIds(taxIds);

  // Papers — izvēlētais panelis, vienmēr rāda visu
  renderPapers(new Set(selected.papers), true);
  // Pārējie paneļi — piemēro displayMode
  renderTaxonomy(taxIds, false);
  renderMethods(methodIds, false);
  renderRequirements(reqIds, false);
}

/**
 * Atjaunina skatu, kad ir izvēlētas vienas vai vairākas prasības (requirements).
 * Caur requirement-taxonomy saitēm atrod saistītos taxonomy, pēc tam paperus un metodes.
 * Requirements panelis ir "avota" panelis.
 */
function updateFromRequirementSelection() {
  const taxIds = new Set();
  getAllRequirementTaxonomyLinks().forEach(rt => {
    if (selected.requirements.has(rt.reqId)) taxIds.add(rt.taxonomyId);
  });
  const paperIds = filterPaperIdsByTaxIds(taxIds);
  const methodIds = getMethodIdsFromPaperIds(paperIds);

  // Requirements — izvēlētais panelis, vienmēr rāda visu
  renderRequirements(new Set(selected.requirements), true);
  // Pārējie paneļi
  renderTaxonomy(taxIds, false);
  renderPapers(paperIds, false);
  renderMethods(methodIds, false);
}

/**
 * Atjaunina skatu, kad ir izvēlēti vieni vai vairāki taxonomy elementi.
 * Taxonomy panelis ir "avota" panelis.
 * Aprēķina saistītos requirement, paper un method ID.
 */
function updateFromTaxonomySelection() {
  const reqIds = new Set();
  getAllRequirementTaxonomyLinks().forEach(rt => {
    if (selected.taxonomy.has(rt.taxonomyId)) reqIds.add(rt.reqId);
  });
  const paperIds = filterPaperIdsByTaxIds(selected.taxonomy);
  const methodIds = getMethodIdsFromPaperIds(paperIds);

  // Taxonomy — izvēlētais panelis, vienmēr rāda visu
  renderTaxonomy(new Set(selected.taxonomy), true);
  // Pārējie paneļi
  renderRequirements(reqIds, false);
  renderPapers(paperIds, false);
  renderMethods(methodIds, false);
}

/**
 * Atjaunina skatu, kad ir izvēlētas vienas vai vairākas metodes (solution methods).
 * Methods panelis ir "avota" panelis.
 * Caur paperiem atrod saistītos taxonomy un requirements.
 */
function updateFromMethodSelection() {
  const paperIds = filterPaperIdsByMethodIds(selected.methods);
  const taxIds = getTaxIdsFromPaperIds(paperIds);
  const reqIds = getReqIdsFromTaxIds(taxIds);

  // Methods — izvēlētais panelis, vienmēr rāda visu
  renderMethods(new Set(selected.methods), true);
  // Pārējie paneļi
  renderPapers(paperIds, false);
  renderTaxonomy(taxIds, false);
  renderRequirements(reqIds, false);
}
