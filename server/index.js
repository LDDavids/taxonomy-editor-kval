/*
* index.js – Express serveris ar MongoDB datubāzes savienojumu.
* Nodrošina REST API CRUD operācijas priekš taxonomy, methods, papers, groups un requirements kolekcijām.
* Iekļauj kaskādes dzēšanu saistītajiem ierakstiem (piemēram, dzēšot taxonomy, tiek dzēsti arī paper_tax un req_tax ieraksti).
*/

const express = require('express');
const cors = require('cors');
const { MongoClient, ObjectId } = require('mongodb');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017";
const DB_NAME = process.env.DB_NAME || "Test1";
const APP_ROOT = path.join(__dirname, '..');

app.use(cors());
app.use(express.json({ limit: '50mb' }));

const client = new MongoClient(MONGO_URI);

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

// Funkcija, kas atjauno MongoDB objektu ID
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
      KodaPrefiks: "optionalString",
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
      KodaPrefiks: "optionalString",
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
      KodaPrefiks: "optionalString",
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
  paper_req: {
    required: ["PaperID", "ReqID"],
    fields: {
      _id: "optionalObjectId",
      PaperID: "id",
      ReqID: "id",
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
      if (!allowedFields.has(field)) errors.push(`${collectionName}[${index}] has unknown field '${field}'.`);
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

async function start() {
  await client.connect();
  console.log("Connected to MongoDB server successfully.");

  const db = client.db(DB_NAME);  

  const col = {
    taxonomy:     db.collection('taxonomy'),
    methods:      db.collection('methods'),
    papers:       db.collection('papers'),
    groups:       db.collection('groups'),
    requirements: db.collection('requirements'),
    paperTax:     db.collection('paper_tax'),
    paperMethod:  db.collection('paper_method'),
    paperReq:     db.collection('paper_req'),
    reqTax:       db.collection('req_tax'),
  };
  const exportCollections = {
    taxonomy: col.taxonomy,
    methods: col.methods,
    papers: col.papers,
    groups: col.groups,
    requirements: col.requirements,
    paper_tax: col.paperTax,
    paper_method: col.paperMethod,
    paper_req: col.paperReq,
    req_tax: col.reqTax,
  };
  const exportCollectionNames = Object.keys(exportCollections);

  // ── EXPORT / IMPORT ───────────────────────────────────────────────────────
  app.get('/api/collections', async (req, res) => {
    try {
      const collections = {};
      await Promise.all(exportCollectionNames.map(async name => {
        collections[name] = await exportCollections[name].countDocuments();
      }));
      res.json({ collections });
    } catch (err) {
      console.error("Collection list failed:", err);
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/export', async (req, res) => {
    try {
      const collections = {};
      await Promise.all(exportCollectionNames.map(async name => {
        const collection = exportCollections[name];
        collections[name] = await collection.find({}).toArray();
      }));

      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="taxonomy-explorer-${stamp}.json"`);
      res.json({
        format: 'taxonomy-explorer-db-export',
        version: 1,
        exportedAt: new Date().toISOString(),
        database: DB_NAME,
        collections,
      });
    } catch (err) {
      console.error("Export failed:", err);
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/export/:collection', async (req, res) => {
    try {
      const { collection } = req.params;
      if (!exportCollections[collection]) {
        return res.status(404).json({ error: `Unknown collection: ${collection}` });
      }

      const docs = await exportCollections[collection].find({}).toArray();
      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${collection}-${stamp}.jsonl"`);
      res.send(toMongoExportLines(docs));
    } catch (err) {
      console.error("Collection export failed:", err);
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/import', async (req, res) => {
    try {
      const body = req.body || {};
      const collections = body.collections || body;
      const names = exportCollectionNames;

      for (const name of names) {
        if (!Array.isArray(collections[name])) {
          return res.status(400).json({ error: `Missing collection array: ${name}` });
        }
      }

      const validationErrors = names.flatMap(name => validateCollectionImport(name, collections[name]));
      if (validationErrors.length > 0) {
        return res.status(400).json({
          error: "Import file does not match expected collection structure.",
          details: validationErrors.slice(0, 1),
          errorCount: validationErrors.length
        });
      }

      const counts = {};
      for (const name of names) {
        const collection = exportCollections[name];
        const docs = collections[name].map(restoreObjectIds);
        await collection.deleteMany({});
        if (docs.length > 0) await collection.insertMany(docs);
        counts[name] = docs.length;
      }

      res.json({ success: true, imported: counts });
    } catch (err) {
      console.error("Import failed:", err);
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/import/:collection', async (req, res) => {
    try {
      const { collection } = req.params;
      if (!exportCollections[collection]) {
        return res.status(404).json({ error: `Unknown collection: ${collection}` });
      }

      const data = getImportCollectionData(req.body, collection);
      if (!Array.isArray(data)) {
        return res.status(400).json({ error: `Expected an array or export file containing ${collection}` });
      }

      const validationErrors = validateCollectionImport(collection, data);
      if (validationErrors.length > 0) {
        return res.status(400).json({
          error: "Import file does not match expected collection structure.",
          details: validationErrors.slice(0, 1),
          errorCount: validationErrors.length
        });
      }

      const docs = data.map(restoreObjectIds);
      await exportCollections[collection].deleteMany({});
      if (docs.length > 0) await exportCollections[collection].insertMany(docs);
      res.json({ success: true, imported: { [collection]: docs.length } });
    } catch (err) {
      console.error("Collection import failed:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // ── GET ALL ────────────────────────────────────────────────────────────────
  app.get('/api/data', async (req, res) => {
    try {
      const [taxonomyRaw, methodsRaw, papersRaw, groupsRaw, requirementsRaw,
             paperTaxRaw, paperMethodRaw, paperReqRaw, reqTaxRaw] =
        await Promise.all([
          col.taxonomy.find({}).toArray(),
          col.methods.find({}).toArray(),
          col.papers.find({}).toArray(),
          col.groups.find({}).toArray(),
          col.requirements.find({}).toArray(),
          col.paperTax.find({}).toArray(),
          col.paperMethod.find({}).toArray(),
          col.paperReq.find({}).toArray(),
          col.reqTax.find({}).toArray(),
        ]);

      const taxonomy = taxonomyRaw.map(d => ({ ...toClient(d), _legacyId: d.ID }));
      const methods = methodsRaw.map(d => ({ ...toClient(d), _legacyId: d.ID }));
      const papers = papersRaw.map(d => ({ ...toClient(d), _legacyId: d.ID }));
      const groups = groupsRaw.map(d => ({ ...toClient(d), _legacyId: d.ID }));
      const requirements = requirementsRaw.map(d => ({ ...toClient(d), _legacyId: d.ID }));

      const taxMap = buildLegacyIdMap(taxonomy);
      const methodMap = buildLegacyIdMap(methods);
      const paperMap = buildLegacyIdMap(papers);
      const groupMap = buildLegacyIdMap(groups);
      const reqMap = buildLegacyIdMap(requirements);

      taxonomy.forEach(t => {
        t.ParentID = translateId(t.ParentID, taxMap);
        delete t._legacyId;
      });
      methods.forEach(m => {
        m.ParentID = translateId(m.ParentID, methodMap);
        delete m._legacyId;
      });
      requirements.forEach(r => {
        r.GrupasID = translateId(r.GrupasID, groupMap);
        delete r._legacyId;
      });
      papers.forEach(p => delete p._legacyId);
      groups.forEach(g => delete g._legacyId);

      const paperTax = translateLinks(paperTaxRaw, { PaperID: paperMap, TaxID: taxMap });
      const paperMethod = translateLinks(paperMethodRaw, { PaperID: paperMap, MethodID: methodMap });
      const paperReq = translateLinks(paperReqRaw, { PaperID: paperMap, ReqID: reqMap });
      const reqTax = translateLinks(reqTaxRaw, { ReqID: reqMap, TaxID: taxMap });

      res.json({ taxonomy, methods, papers, groups, requirements,
                 paperTax, paperMethod, paperReq, reqTax });
    } catch (err) {
      console.error("Error fetching data:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // ── TAXONOMY ──────────────────────────────────────────────────────────────
  app.get('/api/taxonomy', async (req, res) => {
    try { res.json((await col.taxonomy.find({}).toArray()).map(toClient)); }
    catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/taxonomy/:id', async (req, res) => {
    try {
      const item = await col.taxonomy.findOne(idQuery(req.params.id));
      if (!item) return res.status(404).json({ error: "Taxonomy item not found" });
      res.json(toClient(item));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.post('/api/taxonomy', async (req, res) => {
    try {
      const item = cleanWrite(req.body);
      if (!item.Kods) return res.status(400).json({ error: "Kods is required" });
      if (await col.taxonomy.findOne({ Kods: item.Kods }))
        return res.status(409).json({ error: `Taxonomy '${item.Kods}' already exists` });
      const result = await col.taxonomy.insertOne(item);
      res.status(201).json(toClient({ ...item, _id: result.insertedId }));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.put('/api/taxonomy/:id', async (req, res) => {
    try {
      const updates = cleanWrite(req.body);
      const result = await col.taxonomy.findOneAndUpdate(
        idQuery(req.params.id),
        { $set: updates },
        { returnDocument: 'after' }
      );
      if (!result) return res.status(404).json({ error: "Taxonomy item not found" });
      res.json(toClient(result));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // Taxonomy delete: kaskāde uz bērniem + paper_tax + req_tax
  app.delete('/api/taxonomy/:id', async (req, res) => {
    try {
      const all = (await col.taxonomy.find({}).toArray()).map(toClient);
      const toRemove = new Set();
      function collect(tid) {
        toRemove.add(tid);
        all.filter(t => t.ParentID === tid).forEach(c => collect(c.ID));
      }
      collect(req.params.id);
      const ids = [...toRemove];

      const objectIds = ids.filter(ObjectId.isValid).map(id => new ObjectId(id));
      const { deletedCount } = await col.taxonomy.deleteMany({ _id: { $in: objectIds } });
      if (deletedCount === 0) return res.status(404).json({ error: "Taxonomy item not found" });
      await col.paperTax.deleteMany({ TaxID: { $in: ids } });
      await col.reqTax.deleteMany({ TaxID: { $in: ids } });
      res.json({ success: true, removed: ids });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // ── METHODS ───────────────────────────────────────────────────────────────
  app.get('/api/methods', async (req, res) => {
    try { res.json((await col.methods.find({}).toArray()).map(toClient)); }
    catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/methods/:id', async (req, res) => {
    try {
      const item = await col.methods.findOne(idQuery(req.params.id));
      if (!item) return res.status(404).json({ error: "Method not found" });
      res.json(toClient(item));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.post('/api/methods', async (req, res) => {
    try {
      const item = cleanWrite(req.body);
      if (!item.Kods) return res.status(400).json({ error: "Kods is required" });
      if (await col.methods.findOne({ Kods: item.Kods }))
        return res.status(409).json({ error: `Method '${item.Kods}' already exists` });
      const result = await col.methods.insertOne(item);
      res.status(201).json(toClient({ ...item, _id: result.insertedId }));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.put('/api/methods/:id', async (req, res) => {
    try {
      const updates = cleanWrite(req.body);
      const result = await col.methods.findOneAndUpdate(
        idQuery(req.params.id),
        { $set: updates },
        { returnDocument: 'after' }
      );
      if (!result) return res.status(404).json({ error: "Method not found" });
      res.json(toClient(result));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // Methods delete: kaskāde uz bērniem + paper_method
  app.delete('/api/methods/:id', async (req, res) => {
    try {
      const all = (await col.methods.find({}).toArray()).map(toClient);
      const toRemove = new Set();
      function collect(tid) {
        toRemove.add(tid);
        all.filter(t => t.ParentID === tid).forEach(c => collect(c.ID));
      }
      collect(req.params.id);
      const ids = [...toRemove];

      const objectIds = ids.filter(ObjectId.isValid).map(id => new ObjectId(id));
      const { deletedCount } = await col.methods.deleteMany({ _id: { $in: objectIds } });
      if (deletedCount === 0) return res.status(404).json({ error: "Method not found" });
      await col.paperMethod.deleteMany({ MethodID: { $in: ids } });
      res.json({ success: true, removed: ids });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // ── PAPERS ────────────────────────────────────────────────────────────────
  app.get('/api/papers', async (req, res) => {
    try { res.json((await col.papers.find({}).toArray()).map(toClient)); }
    catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/papers/:id', async (req, res) => {
    try {
      const paper = await col.papers.findOne(idQuery(req.params.id));
      if (!paper) return res.status(404).json({ error: "Paper not found" });
      res.json(toClient(paper));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.post('/api/papers', async (req, res) => {
    try {
      const paper = cleanWrite(req.body);
      if (!paper.Kods) return res.status(400).json({ error: "Kods is required" });
      if (await col.papers.findOne({ Kods: paper.Kods }))
        return res.status(409).json({ error: `Paper '${paper.Kods}' already exists` });
      if (paper.Autori && !Array.isArray(paper.Autori)) paper.Autori = [paper.Autori];
      const result = await col.papers.insertOne(paper);
      res.status(201).json(toClient({ ...paper, _id: result.insertedId }));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.put('/api/papers/:id', async (req, res) => {
    try {
      const updates = req.body;
      delete updates.ID;
      if (updates.Autori && !Array.isArray(updates.Autori)) updates.Autori = [updates.Autori];
      const result = await col.papers.findOneAndUpdate(
        idQuery(req.params.id),
        { $set: updates },
        { returnDocument: 'after' }
      );
      if (!result) return res.status(404).json({ error: "Paper not found" });
      res.json(toClient(result));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // Papers delete: kaskāde uz paper_tax + paper_method + paper_req
  app.delete('/api/papers/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const { deletedCount } = await col.papers.deleteOne(idQuery(id));
      if (deletedCount === 0) return res.status(404).json({ error: "Paper not found" });
      await col.paperTax.deleteMany({ PaperID: id });
      await col.paperMethod.deleteMany({ PaperID: id });
      await col.paperReq.deleteMany({ PaperID: id });
      res.json({ success: true, id });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // ── GROUPS ────────────────────────────────────────────────────────────────
  app.get('/api/groups', async (req, res) => {
    try { res.json((await col.groups.find({}).toArray()).map(toClient)); }
    catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/groups/:id', async (req, res) => {
    try {
      const group = await col.groups.findOne(idQuery(req.params.id));
      if (!group) return res.status(404).json({ error: "Group not found" });
      res.json(toClient(group));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.post('/api/groups', async (req, res) => {
    try {
      const group = cleanWrite(req.body);
      if (!group.Kods) return res.status(400).json({ error: "Kods is required" });
      if (await col.groups.findOne({ Kods: group.Kods }))
        return res.status(409).json({ error: `Group '${group.Kods}' already exists` });
      const result = await col.groups.insertOne(group);
      res.status(201).json(toClient({ ...group, _id: result.insertedId }));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.put('/api/groups/:id', async (req, res) => {
    try {
      const updates = cleanWrite(req.body);
      const result = await col.groups.findOneAndUpdate(
        idQuery(req.params.id),
        { $set: updates },
        { returnDocument: 'after' }
      );
      if (!result) return res.status(404).json({ error: "Group not found" });
      res.json(toClient(result));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // Groups delete: pārceļ requirements uz "no group" (GrupasID = null)
  app.delete('/api/groups/:id', async (req, res) => {
    try {
      const { id } = req.params;

      // 1. Pārbaudām, vai grupa eksistē
      const group = await col.groups.findOne(idQuery(id));

      if (!group) {
        return res.status(404).json({ error: "Group not found" });
      }

      // 2. Pārceļam visus requirements no šīs grupas uz "no group" (GrupasID = null)
      const updateResult = await col.requirements.updateMany(
        { GrupasID: id },
        { $set: { GrupasID: null } }
      );

      // 3. Dzēšam grupu
      await col.groups.deleteOne(idQuery(id));

      res.json({
        success: true,
        deletedGroup: id,
        movedRequirements: updateResult.modifiedCount
      });

    } catch (err) {
      console.error("Error deleting group:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // ── REQUIREMENTS ──────────────────────────────────────────────────────────
  app.get('/api/requirements', async (req, res) => {
    try { res.json((await col.requirements.find({}).toArray()).map(toClient)); }
    catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/requirements/:id', async (req, res) => {
    try {
      const req_ = await col.requirements.findOne(idQuery(req.params.id));
      if (!req_) return res.status(404).json({ error: "Requirement not found" });
      res.json(toClient(req_));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.post('/api/requirements', async (req, res) => {
    try {
      const requirement = cleanWrite(req.body);
      if (!requirement.Kods) return res.status(400).json({ error: "Kods is required" });
      if (await col.requirements.findOne({ Kods: requirement.Kods }))
        return res.status(409).json({ error: `Requirement '${requirement.Kods}' already exists` });
      const result = await col.requirements.insertOne(requirement);
      res.status(201).json(toClient({ ...requirement, _id: result.insertedId }));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.put('/api/requirements/:id', async (req, res) => {
    try {
      const updates = cleanWrite(req.body);
      const result = await col.requirements.findOneAndUpdate(
        idQuery(req.params.id),
        { $set: updates },
        { returnDocument: 'after' }
      );
      if (!result) return res.status(404).json({ error: "Requirement not found" });
      res.json(toClient(result));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // Requirements delete: kaskāde uz req_tax + paper_req
  app.delete('/api/requirements/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const { deletedCount } = await col.requirements.deleteOne(idQuery(id));
      if (deletedCount === 0) return res.status(404).json({ error: "Requirement not found" });
      await col.reqTax.deleteMany({ ReqID: id });
      await col.paperReq.deleteMany({ ReqID: id });
      res.json({ success: true, id });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // ── PAPER_TAX links ───────────────────────────────────────────────────────
  app.get('/api/paper-tax/:paperId', async (req, res) => {
    try {
      const links = await col.paperTax.find({ PaperID: req.params.paperId }, { projection: { _id: 0 } }).toArray();
      res.json(links.map(l => l.TaxID));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });
 
  app.put('/api/paper-tax/:paperId', async (req, res) => {
    try {
      const { paperId } = req.params;
      const { taxIds } = req.body;
      await col.paperTax.deleteMany({ PaperID: paperId });
      if (taxIds && taxIds.length > 0)
        await col.paperTax.insertMany(taxIds.map(tid => ({ PaperID: paperId, TaxID: tid })));
      res.json({ success: true, PaperID: paperId, taxIds });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });
 
  // ── PAPER_METHOD links ────────────────────────────────────────────────────
  app.get('/api/paper-method/:paperId', async (req, res) => {
    try {
      const links = await col.paperMethod.find({ PaperID: req.params.paperId }, { projection: { _id: 0 } }).toArray();
      res.json(links.map(l => l.MethodID));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });
 
  app.put('/api/paper-method/:paperId', async (req, res) => {
    try {
      const { paperId } = req.params;
      const { methodIds } = req.body;
      await col.paperMethod.deleteMany({ PaperID: paperId });
      if (methodIds && methodIds.length > 0)
        await col.paperMethod.insertMany(methodIds.map(mid => ({ PaperID: paperId, MethodID: mid })));
      res.json({ success: true, PaperID: paperId, methodIds });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // ── PAPER_REQ links ───────────────────────────────────────────────────────
  app.get('/api/paper-req/:paperId', async (req, res) => {
    try {
      const links = await col.paperReq.find({ PaperID: req.params.paperId }, { projection: { _id: 0 } }).toArray();
      res.json(links.map(l => l.ReqID));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });
 
  app.put('/api/paper-req/:paperId', async (req, res) => {
    try {
      const { paperId } = req.params;
      const { reqIds } = req.body;
      await col.paperReq.deleteMany({ PaperID: paperId });
      if (reqIds && reqIds.length > 0)
        await col.paperReq.insertMany(reqIds.map(rid => ({ PaperID: paperId, ReqID: rid })));
      res.json({ success: true, PaperID: paperId, reqIds });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });
  // ── REQ_TAX links ─────────────────────────────────────────────────────────
  app.get('/api/req-tax/:reqId', async (req, res) => {
    try {
      const links = await col.reqTax.find({ ReqID: req.params.reqId }, { projection: { _id: 0 } }).toArray();
      res.json(links.map(l => l.TaxID));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.put('/api/req-tax/:reqId', async (req, res) => {
    try {
      const { reqId } = req.params;
      const { taxIds } = req.body;
      await col.reqTax.deleteMany({ ReqID: reqId });
      if (taxIds && taxIds.length > 0)
        await col.reqTax.insertMany(taxIds.map(tid => ({ ReqID: reqId, TaxID: tid })));
      res.json({ success: true, ReqID: reqId, taxIds });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  ["Data", "Groups", "Methods", "Papers", "Requirements", "Taxonomy", "Home"].forEach(viewDir => {
    app.use(`/${viewDir}`, express.static(path.join(APP_ROOT, 'views', viewDir)));
  });
  app.use(express.static(APP_ROOT));
  app.get('/', (req, res) => {
    res.sendFile(path.join(APP_ROOT, 'views', 'Home', 'index.html'));
  });

  app.listen(PORT, () => {
    console.log(`Express API Server is running at http://localhost:${PORT}`);
  });
}

start().catch(console.dir);
