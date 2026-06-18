/**
 * importExportUtils.js — ObjectId atjaunošana, JSONL veidošana un kolekciju struktūras validācija.
 */

const { ObjectId } = require('mongodb');

function restoreObjectIds(value) {
  if (Array.isArray(value)) return value.map(restoreObjectIds);
  if (!value || typeof value !== 'object') return value;
  if (Object.keys(value).length === 1 && value.$oid && ObjectId.isValid(value.$oid)) {
    return new ObjectId(value.$oid);
  }

  const restored = {};
  Object.entries(value).forEach(([key, itemValue]) => {
    if (key === '_id' && typeof itemValue === 'string' && ObjectId.isValid(itemValue)) {
      restored[key] = new ObjectId(itemValue);
    } else {
      restored[key] = restoreObjectIds(itemValue);
    }
  });
  return restored;
}

function toMongoExportLines(docs) {
  return docs.map(doc => JSON.stringify(doc)).join('\n') + (docs.length ? '\n' : '');
}

function getImportCollectionData(payload, collectionName) {
  if (Array.isArray(payload)) return payload;
  if (payload?.collections && Array.isArray(payload.collections[collectionName])) {
    return payload.collections[collectionName];
  }
  if (Array.isArray(payload?.[collectionName])) return payload[collectionName];
  return null;
}

const collectionSchemas = {
  taxonomy: {
    required: ["Kods", "Nosaukums"],
    fields: {
      _id: "optionalObjectId",
      Kods: "string",
      Nosaukums: "string",
      Apraksts: "optionalString",
      ParentID: "optionalNullableId",
      SortOrder: "optionalNumber",
    }
  },
  methods: {
    required: ["Kods", "Nosaukums"],
    fields: {
      _id: "optionalObjectId",
      Kods: "string",
      Nosaukums: "string",
      Apraksts: "optionalString",
      ParentID: "optionalNullableId",
      SortOrder: "optionalNumber",
    }
  },
  papers: {
    required: ["Kods", "Nosaukums"],
    fields: {
      _id: "optionalObjectId",
      Kods: "string",
      Nosaukums: "string",
      Autori: "optionalStringArray",
      Gads: "optionalNumber",
      URL: "optionalNullableString",
      SortOrder: "optionalNumber",
    }
  },
  groups: {
    required: ["Kods", "Nosaukums"],
    fields: {
      _id: "optionalObjectId",
      Kods: "string",
      Nosaukums: "string",
      Apraksts: "optionalString",
      SortOrder: "optionalNumber",
    }
  },
  requirements: {
    required: ["Kods", "Apraksts"],
    fields: {
      _id: "optionalObjectId",
      Kods: "string",
      Apraksts: "string",
      GrupasID: "optionalNullableId",
      SortOrder: "optionalNumber",
    }
  },
  paper_tax: {
    required: ["PaperID", "TaxID"],
    fields: {
      _id: "optionalObjectId",
      PaperID: "id",
      TaxID: "id",
    }
  },
  paper_method: {
    required: ["PaperID", "MethodID"],
    fields: {
      _id: "optionalObjectId",
      PaperID: "id",
      MethodID: "id",
    }
  },
  req_tax: {
    required: ["ReqID", "TaxID"],
    fields: {
      _id: "optionalObjectId",
      ReqID: "id",
      TaxID: "id",
    }
  },
};

const deprecatedImportFields = new Set(["KodaPrefiks"]);

function isObjectIdLike(value) {
  if (typeof value === "string") return ObjectId.isValid(value) || value.length > 0;
  return Boolean(value && typeof value === "object" && typeof value.$oid === "string" && ObjectId.isValid(value.$oid));
}

function matchesFieldType(value, type) {
  if (type.startsWith("optional") && value === undefined) return true;
  switch (type) {
    case "string":
      return typeof value === "string";
    case "optionalString":
      return value === undefined || typeof value === "string";
    case "optionalNullableString":
      return value === undefined || value === null || typeof value === "string";
    case "number":
      return typeof value === "number" && Number.isFinite(value);
    case "optionalNumber":
      return value === undefined || (typeof value === "number" && Number.isFinite(value));
    case "optionalStringArray":
      return value === undefined || (Array.isArray(value) && value.every(item => typeof item === "string"));
    case "id":
      return isObjectIdLike(value);
    case "optionalNullableId":
      return value === undefined || value === null || value === "" || isObjectIdLike(value);
    case "optionalObjectId":
      return value === undefined || isObjectIdLike(value);
    default:
      return false;
  }
}

function validateCollectionImport(collectionName, docs) {
  const schema = collectionSchemas[collectionName];
  if (!schema) return [`Unknown collection schema: ${collectionName}`];
  if (!Array.isArray(docs)) return [`${collectionName} must be an array.`];

  const allowedFields = new Set(Object.keys(schema.fields));
  const errors = [];

  docs.forEach((doc, index) => {
    if (!doc || typeof doc !== "object" || Array.isArray(doc)) {
      errors.push(`${collectionName}[${index}] must be an object.`);
      return;
    }

    Object.keys(doc).forEach(field => {
      if (!allowedFields.has(field) && !deprecatedImportFields.has(field)) {
        errors.push(`${collectionName}[${index}] has unknown field '${field}'.`);
      }
    });

    schema.required.forEach(field => {
      if (doc[field] === undefined || doc[field] === null || doc[field] === "") {
        errors.push(`${collectionName}[${index}] is missing required field '${field}'.`);
      }
    });

    Object.entries(schema.fields).forEach(([field, type]) => {
      if (!matchesFieldType(doc[field], type)) {
        errors.push(`${collectionName}[${index}].${field} has invalid type.`);
      }
    });
  });

  return errors;
}

function normalizeImportDoc(doc) {
  if (!doc || typeof doc !== "object" || Array.isArray(doc)) return doc;
  const normalized = { ...doc };
  deprecatedImportFields.forEach(field => delete normalized[field]);
  return normalized;
}

module.exports = {
  restoreObjectIds,
  toMongoExportLines,
  getImportCollectionData,
  validateCollectionImport,
  normalizeImportDoc
};
