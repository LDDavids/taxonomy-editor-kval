/**
 * clientTransforms.js — Mongo dokumentu pārveidošana API formātā un ID saišu tulkošana.
 */

const { ObjectId } = require('mongodb');

function idQuery(id) {
  return ObjectId.isValid(id) ? { _id: new ObjectId(id) } : { ID: id };
}

function toClient(doc) {
  if (!doc) return null;
  const { _id, ID: oldId, ...rest } = doc;
  return {
    ...rest,
    ID: String(_id),
    Kods: rest.Kods || oldId || ''
  };
}

function buildLegacyIdMap(items) {
  return new Map(items.map(item => [item._legacyId, item.ID]).filter(([oldId]) => oldId));
}

function translateId(value, map) {
  if (value === null || value === undefined || value === '') return value;
  return map.get(value) || String(value);
}

function translateLinks(links, fieldMaps) {
  return links.map(link => {
    const translated = { ...link };
    delete translated._id;
    Object.entries(fieldMaps).forEach(([field, map]) => {
      translated[field] = translateId(link[field], map);
    });
    return translated;
  });
}

function cleanWrite(body) {
  const item = { ...body };
  delete item.ID;
  return item;
}

function removeCodePrefixField(item) {
  delete item.KodaPrefiks;
  return item;
}

function toElementClient(doc) {
  return removeCodePrefixField(toClient(doc));
}

function toGroupClient(doc) {
  return removeCodePrefixField(toClient(doc));
}

module.exports = {
  idQuery,
  toClient,
  buildLegacyIdMap,
  translateId,
  translateLinks,
  cleanWrite,
  removeCodePrefixField,
  toElementClient,
  toGroupClient
};
