/**
 * paperUtils.js — autoru normalizēšana un automātiska paper koda ģenerēšana.
 */

function parseAuthorsInput(value) {
  return String(value || "")
    .split(/[;,|\n]+/)
    .map(author => author.trim().replace(/\s+/g, " "))
    .filter(Boolean);
}

function normalizePaperAuthors(authors) {
  if (Array.isArray(authors)) return authors.map(author => String(author).trim()).filter(Boolean);
  return parseAuthorsInput(authors);
}

function codeSlug(value) {
  return String(value || "")
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 24)
    .toUpperCase();
}

async function generatePaperCode(collection, paper) {
  const yearPart = paper.Gads ? String(paper.Gads) : "ND";
  const titlePart = codeSlug(paper.Nosaukums) || "PAPER";
  const baseCode = `P-${yearPart}-${titlePart}`;
  let candidate = baseCode;
  let counter = 2;

  while (await collection.findOne({ Kods: candidate })) {
    candidate = `${baseCode}-${counter}`;
    counter += 1;
  }

  return candidate;
}

module.exports = {
  parseAuthorsInput,
  normalizePaperAuthors,
  codeSlug,
  generatePaperCode
};
