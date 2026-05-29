/*
* index.js – Express serveris ar MongoDB datubāzes savienojumu.
* Nodrošina REST API CRUD operācijas priekš taxonomy, methods, papers, groups un requirements kolekcijām.
* Iekļauj kaskādes dzēšanu saistītajiem ierakstiem (piemēram, dzēšot taxonomy, tiek dzēsti arī paper_tax un method_tax ieraksti).
*/

const express = require('express');
const cors = require('cors');
const { MongoClient } = require('mongodb');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

const uri = "mongodb://localhost:27017";
const client = new MongoClient(uri);

async function start() {
  await client.connect();
  console.log("Connected to MongoDB server successfully.");

  // Tavas datubāzes nosaukums. "Test1" vietā ievadi savu datubāzes nosaukumu.
  const db = client.db('Test1');  

  const col = {
    taxonomy:     db.collection('taxonomy'),
    methods:      db.collection('methods'),
    papers:       db.collection('papers'),
    groups:       db.collection('groups'),
    requirements: db.collection('requirements'),
    paperTax:     db.collection('paper_tax'),
    paperMethod:  db.collection('paper_method'),
    methodTax:    db.collection('method_tax'),
    reqTax:       db.collection('req_tax'),
  };

  // ── GET ALL ────────────────────────────────────────────────────────────────
  app.get('/api/data', async (req, res) => {
    try {
      const [taxonomy, methods, papers, groups, requirements,
             paperTax, paperMethod, methodTax, reqTax] =
        await Promise.all([
          col.taxonomy.find({}, { projection: { _id: 0 } }).toArray(),
          col.methods.find({}, { projection: { _id: 0 } }).toArray(),
          col.papers.find({}, { projection: { _id: 0 } }).toArray(),
          col.groups.find({}, { projection: { _id: 0 } }).toArray(),
          col.requirements.find({}, { projection: { _id: 0 } }).toArray(),
          col.paperTax.find({}, { projection: { _id: 0 } }).toArray(),
          col.paperMethod.find({}, { projection: { _id: 0 } }).toArray(),
          col.methodTax.find({}, { projection: { _id: 0 } }).toArray(),
          col.reqTax.find({}, { projection: { _id: 0 } }).toArray(),
        ]);
      res.json({ taxonomy, methods, papers, groups, requirements,
                 paperTax, paperMethod, methodTax, reqTax });
    } catch (err) {
      console.error("Error fetching data:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // ── TAXONOMY ──────────────────────────────────────────────────────────────
  app.get('/api/taxonomy', async (req, res) => {
    try { res.json(await col.taxonomy.find({}, { projection: { _id: 0 } }).toArray()); }
    catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/taxonomy/:id', async (req, res) => {
    try {
      const item = await col.taxonomy.findOne({ ID: req.params.id }, { projection: { _id: 0 } });
      if (!item) return res.status(404).json({ error: "Taxonomy item not found" });
      res.json(item);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.post('/api/taxonomy', async (req, res) => {
    try {
      const item = req.body;
      if (!item.ID) return res.status(400).json({ error: "ID is required" });
      if (await col.taxonomy.findOne({ ID: item.ID }))
        return res.status(409).json({ error: `Taxonomy '${item.ID}' already exists` });
      await col.taxonomy.insertOne(item);
      res.status(201).json(item);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.put('/api/taxonomy/:id', async (req, res) => {
    try {
      const result = await col.taxonomy.findOneAndUpdate(
        { ID: req.params.id },
        { $set: req.body },
        { returnDocument: 'after', projection: { _id: 0 } }
      );
      if (!result) return res.status(404).json({ error: "Taxonomy item not found" });
      res.json(result);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // Taxonomy delete: kaskāde uz bērniem + paper_tax + method_tax + req_tax
  app.delete('/api/taxonomy/:id', async (req, res) => {
    try {
      const all = await col.taxonomy.find({}, { projection: { _id: 0 } }).toArray();
      const toRemove = new Set();
      function collect(tid) {
        toRemove.add(tid);
        all.filter(t => t.ParentID === tid).forEach(c => collect(c.ID));
      }
      collect(req.params.id);
      const ids = [...toRemove];

      const { deletedCount } = await col.taxonomy.deleteMany({ ID: { $in: ids } });
      if (deletedCount === 0) return res.status(404).json({ error: "Taxonomy item not found" });
      await col.paperTax.deleteMany({ TaxID: { $in: ids } });
      await col.methodTax.deleteMany({ TaxID: { $in: ids } });
      await col.reqTax.deleteMany({ TaxID: { $in: ids } });
      res.json({ success: true, removed: ids });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // ── METHODS ───────────────────────────────────────────────────────────────
  app.get('/api/methods', async (req, res) => {
    try { res.json(await col.methods.find({}, { projection: { _id: 0 } }).toArray()); }
    catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/methods/:id', async (req, res) => {
    try {
      const item = await col.methods.findOne({ ID: req.params.id }, { projection: { _id: 0 } });
      if (!item) return res.status(404).json({ error: "Method not found" });
      res.json(item);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.post('/api/methods', async (req, res) => {
    try {
      const item = req.body;
      if (!item.ID) return res.status(400).json({ error: "ID is required" });
      if (await col.methods.findOne({ ID: item.ID }))
        return res.status(409).json({ error: `Method '${item.ID}' already exists` });
      await col.methods.insertOne(item);
      res.status(201).json(item);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.put('/api/methods/:id', async (req, res) => {
    try {
      const result = await col.methods.findOneAndUpdate(
        { ID: req.params.id },
        { $set: req.body },
        { returnDocument: 'after', projection: { _id: 0 } }
      );
      if (!result) return res.status(404).json({ error: "Method not found" });
      res.json(result);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // Methods delete: kaskāde uz bērniem + method_tax + paper_method
  app.delete('/api/methods/:id', async (req, res) => {
    try {
      const all = await col.methods.find({}, { projection: { _id: 0 } }).toArray();
      const toRemove = new Set();
      function collect(tid) {
        toRemove.add(tid);
        all.filter(t => t.ParentID === tid).forEach(c => collect(c.ID));
      }
      collect(req.params.id);
      const ids = [...toRemove];

      const { deletedCount } = await col.methods.deleteMany({ ID: { $in: ids } });
      if (deletedCount === 0) return res.status(404).json({ error: "Method not found" });
      await col.methodTax.deleteMany({ MethodID: { $in: ids } });
      await col.paperMethod.deleteMany({ MethodID: { $in: ids } });
      res.json({ success: true, removed: ids });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // ── PAPERS ────────────────────────────────────────────────────────────────
  app.get('/api/papers', async (req, res) => {
    try { res.json(await col.papers.find({}, { projection: { _id: 0 } }).toArray()); }
    catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/papers/:id', async (req, res) => {
    try {
      const paper = await col.papers.findOne({ ID: req.params.id }, { projection: { _id: 0 } });
      if (!paper) return res.status(404).json({ error: "Paper not found" });
      res.json(paper);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.post('/api/papers', async (req, res) => {
    try {
      const paper = req.body;
      if (!paper.ID) return res.status(400).json({ error: "ID is required" });
      if (await col.papers.findOne({ ID: paper.ID }))
        return res.status(409).json({ error: `Paper '${paper.ID}' already exists` });
      if (paper.Autori && !Array.isArray(paper.Autori)) paper.Autori = [paper.Autori];
      await col.papers.insertOne(paper);
      res.status(201).json(paper);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.put('/api/papers/:id', async (req, res) => {
    try {
      const updates = req.body;
      if (updates.Autori && !Array.isArray(updates.Autori)) updates.Autori = [updates.Autori];
      const result = await col.papers.findOneAndUpdate(
        { ID: req.params.id },
        { $set: updates },
        { returnDocument: 'after', projection: { _id: 0 } }
      );
      if (!result) return res.status(404).json({ error: "Paper not found" });
      res.json(result);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // Papers delete: kaskāde uz paper_tax + paper_method
  app.delete('/api/papers/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const { deletedCount } = await col.papers.deleteOne({ ID: id });
      if (deletedCount === 0) return res.status(404).json({ error: "Paper not found" });
      await col.paperTax.deleteMany({ PaperID: id });
      await col.paperMethod.deleteMany({ PaperID: id });
      res.json({ success: true, id });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // ── GROUPS ────────────────────────────────────────────────────────────────
  app.get('/api/groups', async (req, res) => {
    try { res.json(await col.groups.find({}, { projection: { _id: 0 } }).toArray()); }
    catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/groups/:id', async (req, res) => {
    try {
      const group = await col.groups.findOne({ ID: req.params.id }, { projection: { _id: 0 } });
      if (!group) return res.status(404).json({ error: "Group not found" });
      res.json(group);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.post('/api/groups', async (req, res) => {
    try {
      const group = req.body;
      if (!group.ID) return res.status(400).json({ error: "ID is required" });
      if (await col.groups.findOne({ ID: group.ID }))
        return res.status(409).json({ error: `Group '${group.ID}' already exists` });
      await col.groups.insertOne(group);
      res.status(201).json(group);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.put('/api/groups/:id', async (req, res) => {
    try {
      const result = await col.groups.findOneAndUpdate(
        { ID: req.params.id },
        { $set: req.body },
        { returnDocument: 'after', projection: { _id: 0 } }
      );
      if (!result) return res.status(404).json({ error: "Group not found" });
      res.json(result);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // Groups delete: pārceļ requirements uz "no group" (GrupasID = null)
  app.delete('/api/groups/:id', async (req, res) => {
    try {
      const { id } = req.params;

      // 1. Pārbaudām, vai grupa eksistē
      const group = await col.groups.findOne({ ID: id }, { projection: { _id: 0 } });

      if (!group) {
        return res.status(404).json({ error: "Group not found" });
      }

      // 2. Pārceļam visus requirements no šīs grupas uz "no group" (GrupasID = null)
      const updateResult = await col.requirements.updateMany(
        { GrupasID: id },
        { $set: { GrupasID: null } }
      );

      // 3. Dzēšam grupu
      await col.groups.deleteOne({ ID: id });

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
    try { res.json(await col.requirements.find({}, { projection: { _id: 0 } }).toArray()); }
    catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/requirements/:id', async (req, res) => {
    try {
      const req_ = await col.requirements.findOne({ ID: req.params.id }, { projection: { _id: 0 } });
      if (!req_) return res.status(404).json({ error: "Requirement not found" });
      res.json(req_);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.post('/api/requirements', async (req, res) => {
    try {
      const requirement = req.body;
      if (!requirement.ID) return res.status(400).json({ error: "ID is required" });
      if (await col.requirements.findOne({ ID: requirement.ID }))
        return res.status(409).json({ error: `Requirement '${requirement.ID}' already exists` });
      await col.requirements.insertOne(requirement);
      res.status(201).json(requirement);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.put('/api/requirements/:id', async (req, res) => {
    try {
      const result = await col.requirements.findOneAndUpdate(
        { ID: req.params.id },
        { $set: req.body },
        { returnDocument: 'after', projection: { _id: 0 } }
      );
      if (!result) return res.status(404).json({ error: "Requirement not found" });
      res.json(result);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // Requirements delete: kaskāde uz req_tax
  app.delete('/api/requirements/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const { deletedCount } = await col.requirements.deleteOne({ ID: id });
      if (deletedCount === 0) return res.status(404).json({ error: "Requirement not found" });
      await col.reqTax.deleteMany({ ReqID: id });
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
 
  // ── METHOD_TAX links ──────────────────────────────────────────────────────
  app.get('/api/method-tax/:methodId', async (req, res) => {
    try {
      const links = await col.methodTax.find({ MethodID: req.params.methodId }, { projection: { _id: 0 } }).toArray();
      res.json(links.map(l => l.TaxID));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.put('/api/method-tax/:methodId', async (req, res) => {
    try {
      const { methodId } = req.params;
      const { taxIds } = req.body;
      await col.methodTax.deleteMany({ MethodID: methodId });
      if (taxIds && taxIds.length > 0)
        await col.methodTax.insertMany(taxIds.map(tid => ({ MethodID: methodId, TaxID: tid })));
      res.json({ success: true, MethodID: methodId, taxIds });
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

  app.listen(PORT, () => {
    console.log(`Express API Server is running at http://localhost:${PORT}`);
  });
}

start().catch(console.dir);