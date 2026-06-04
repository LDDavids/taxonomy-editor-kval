/**
 * dataService.js — Ielādē datus no API vienreiz lapas ielādes laikā.
 * Visas pārējās service funkcijas lasās no šiem globālajiem masīviem sinhroni.
 * Pēc jebkuras rakstīšanas operācijas izsauc refreshCache() + updateView().
 */

const API = window.location.protocol === "file:" ? "http://localhost:3000/api" : "/api";

// Globālie kešatmiņas masīvi — aizpilda initData()
let TAXONOMY    = [];
let METHODS     = [];
let PAPERS      = [];
let GROUPS      = [];
let REQUIREMENTS = [];
let PAPER_TAX   = [];   // { PaperID, TaxID }
let REQ_TAX     = [];   // { ReqID, TaxID }
let PAPER_METHOD = [];   // { PaperID, MethodID }
let PAPER_REQ   = [];   // { PaperID, ReqID }

async function initData() {
  const res = await fetch(`${API}/data`);
  if (!res.ok) throw new Error("Failed to load data from API");
  const d = await res.json();
  TAXONOMY     = d.taxonomy     || [];
  METHODS      = d.methods      || [];
  PAPERS       = d.papers       || [];
  GROUPS       = d.groups       || [];
  REQUIREMENTS = d.requirements || [];
  PAPER_TAX    = d.paperTax     || [];
  REQ_TAX      = d.reqTax       || [];
  PAPER_METHOD = d.paperMethod  || [];
  PAPER_REQ    = d.paperReq     || [];
}

// Izsauc pēc jebkuras CRUD operācijas, lai atjaunotu kešu
async function refreshCache() {
  await initData();
}
