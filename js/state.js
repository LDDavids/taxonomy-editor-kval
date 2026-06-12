/**
 * state.js — Globālais lietotnes stāvoklis.
 *
 * Glabā pašreizējo lietotāja izvēli katrā no četrām kategorijām
 * (papers, requirements, taxonomy, methods), kā arī filtra un
 * attēlošanas režīmu (OR/AND, highlight/filter).
 */

// Pašreizējā lietotāja izvēle katrā kategorijā.
// Katra Set satur izvēlēto elementu ID.
const selected = {
  papers: new Set(),
  requirements: new Set(),
  taxonomy: new Set(),
  methods: new Set()
};

// Filtra loģikas režīms: "OR" — pietiek ar vienu atbilstību,
// "AND" — jāatbilst visiem izvēlētajiem elementiem.
let filterMode = "OR";

// Attēlošanas režīms: "highlight" — rāda visu, bet neaktīvos pelēko,
// "filter" — rāda tikai saistītos elementus.
let displayMode = "highlight";

// Rediģēšanas režīms: "disable" — tikai skatīšana, 
// "enable" – ļauj rediģēt taxonomy struktūru un saites.
let editMode = "disable"; 

// Show only related režīmā notur tikko klikšķināto source elementu redzamu.
let pendingSourceAnchor = {
  source: null,
  id: null,
  offset: 0
};

// Papers kārtošana.
let paperSortBy = "year";
let paperSortDirection = "desc";
