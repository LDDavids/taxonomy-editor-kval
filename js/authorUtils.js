/** 
 * authorUtils.js — Autoru vārdu formatēšanas loģika.
 * 
 */ 

function formatAuthorName(author) {
  const parts = String(author || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0];

  const lastName = parts[parts.length - 1];
  const initials = parts
    .slice(0, -1)
    .map(part => `${part.charAt(0).toUpperCase()}.`)
    .join(" ");
  return `${initials} ${lastName}`;
}

function formatAuthors(authors, limit = 4) {
  const list = Array.isArray(authors)
    ? authors
    : String(authors || "").split(",").map(author => author.trim());
  const formatted = list.map(formatAuthorName).filter(Boolean);
  if (formatted.length <= limit) return formatted.join(", ");
  else {
    const remaining = formatted.length + 1 - limit ;
    const suffix = remaining === 1 ? "author" : "authors";
    return `${formatted.slice(0, limit - 1).join(", ")} + ${remaining} ${suffix}`;
  }
}

function parseAuthorsInput(value) {
  return String(value || "")
    .split(/[;,|\n]+/)
    .map(author => author.trim().replace(/\s+/g, " "))
    .filter(Boolean);
}

function authorsToInputValue(authors) {
  if (Array.isArray(authors)) return authors.filter(Boolean).join(", ");
  return String(authors || "");
}
