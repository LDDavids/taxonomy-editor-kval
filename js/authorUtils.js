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

function formatAuthors(authors, limit = 3) {
  const list = Array.isArray(authors)
    ? authors
    : String(authors || "").split(",").map(author => author.trim());
  const formatted = list.map(formatAuthorName).filter(Boolean);
  if (formatted.length <= limit) return formatted.join(", ");

  const remaining = formatted.length - limit;
  const suffix = remaining === 1 ? "author" : "authors";
  return `${formatted.slice(0, limit).join(", ")} + ${remaining} ${suffix}`;
}
