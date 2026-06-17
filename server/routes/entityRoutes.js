/**
 * entityRoutes.js — taxonomy, methods, papers, groups un requirements CRUD operācijas.
 */

const { ObjectId } = require('mongodb');
const {
  idQuery,
  toClient,
  toElementClient,
  toGroupClient,
  cleanWrite,
  removeCodePrefixField
} = require('../utils/clientTransforms');
const { normalizePaperAuthors, generatePaperCode } = require('../utils/paperUtils');

function registerTaxonomyRoutes(app, col) {
  app.get('/api/taxonomy', async (req, res) => {
    try { res.json((await col.taxonomy.find({}).toArray()).map(toElementClient)); }
    catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/taxonomy/:id', async (req, res) => {
    try {
      const item = await col.taxonomy.findOne(idQuery(req.params.id));
      if (!item) return res.status(404).json({ error: "Taxonomy item not found" });
      res.json(toElementClient(item));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.post('/api/taxonomy', async (req, res) => {
    try {
      const item = removeCodePrefixField(cleanWrite(req.body));
      if (!item.Kods) return res.status(400).json({ error: "Kods is required" });
      if (await col.taxonomy.findOne({ Kods: item.Kods }))
        return res.status(409).json({ error: `Taxonomy '${item.Kods}' already exists` });
      const result = await col.taxonomy.insertOne(item);
      res.status(201).json(toElementClient({ ...item, _id: result.insertedId }));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.put('/api/taxonomy/:id', async (req, res) => {
    try {
      const updates = removeCodePrefixField(cleanWrite(req.body));
      const result = await col.taxonomy.findOneAndUpdate(
        idQuery(req.params.id),
        { $set: updates, $unset: { KodaPrefiks: "" } },
        { returnDocument: 'after' }
      );
      if (!result) return res.status(404).json({ error: "Taxonomy item not found" });
      res.json(toElementClient(result));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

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
}

function registerMethodsRoutes(app, col) {
  app.get('/api/methods', async (req, res) => {
    try { res.json((await col.methods.find({}).toArray()).map(toElementClient)); }
    catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/methods/:id', async (req, res) => {
    try {
      const item = await col.methods.findOne(idQuery(req.params.id));
      if (!item) return res.status(404).json({ error: "Method not found" });
      res.json(toElementClient(item));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.post('/api/methods', async (req, res) => {
    try {
      const item = removeCodePrefixField(cleanWrite(req.body));
      if (!item.Kods) return res.status(400).json({ error: "Kods is required" });
      if (await col.methods.findOne({ Kods: item.Kods }))
        return res.status(409).json({ error: `Method '${item.Kods}' already exists` });
      const result = await col.methods.insertOne(item);
      res.status(201).json(toElementClient({ ...item, _id: result.insertedId }));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.put('/api/methods/:id', async (req, res) => {
    try {
      const updates = removeCodePrefixField(cleanWrite(req.body));
      const result = await col.methods.findOneAndUpdate(
        idQuery(req.params.id),
        { $set: updates, $unset: { KodaPrefiks: "" } },
        { returnDocument: 'after' }
      );
      if (!result) return res.status(404).json({ error: "Method not found" });
      res.json(toElementClient(result));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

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
}

function registerPapersRoutes(app, col) {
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
      if (!paper.Kods) paper.Kods = await generatePaperCode(col.papers, paper);
      if (await col.papers.findOne({ Kods: paper.Kods }))
        return res.status(409).json({ error: `Paper '${paper.Kods}' already exists` });
      paper.Autori = normalizePaperAuthors(paper.Autori);
      const result = await col.papers.insertOne(paper);
      res.status(201).json(toClient({ ...paper, _id: result.insertedId }));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.put('/api/papers/:id', async (req, res) => {
    try {
      const updates = req.body;
      delete updates.ID;
      if ("Autori" in updates) updates.Autori = normalizePaperAuthors(updates.Autori);
      const result = await col.papers.findOneAndUpdate(
        idQuery(req.params.id),
        { $set: updates },
        { returnDocument: 'after' }
      );
      if (!result) return res.status(404).json({ error: "Paper not found" });
      res.json(toClient(result));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.delete('/api/papers/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const { deletedCount } = await col.papers.deleteOne(idQuery(id));
      if (deletedCount === 0) return res.status(404).json({ error: "Paper not found" });
      await col.paperTax.deleteMany({ PaperID: id });
      await col.paperMethod.deleteMany({ PaperID: id });
      res.json({ success: true, id });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });
}

function registerGroupsRoutes(app, col) {
  app.get('/api/groups', async (req, res) => {
    try { res.json((await col.groups.find({}).toArray()).map(toGroupClient)); }
    catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/groups/:id', async (req, res) => {
    try {
      const group = await col.groups.findOne(idQuery(req.params.id));
      if (!group) return res.status(404).json({ error: "Group not found" });
      res.json(toGroupClient(group));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.post('/api/groups', async (req, res) => {
    try {
      const group = removeCodePrefixField(cleanWrite(req.body));
      if (!group.Kods) return res.status(400).json({ error: "Kods is required" });
      if (await col.groups.findOne({ Kods: group.Kods }))
        return res.status(409).json({ error: `Group '${group.Kods}' already exists` });
      const result = await col.groups.insertOne(group);
      res.status(201).json(toGroupClient({ ...group, _id: result.insertedId }));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.put('/api/groups/:id', async (req, res) => {
    try {
      const updates = removeCodePrefixField(cleanWrite(req.body));
      const result = await col.groups.findOneAndUpdate(
        idQuery(req.params.id),
        { $set: updates, $unset: { KodaPrefiks: "" } },
        { returnDocument: 'after' }
      );
      if (!result) return res.status(404).json({ error: "Group not found" });
      res.json(toGroupClient(result));
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  app.delete('/api/groups/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const group = await col.groups.findOne(idQuery(id));

      if (!group) {
        return res.status(404).json({ error: "Group not found" });
      }

      const updateResult = await col.requirements.updateMany(
        { GrupasID: id },
        { $set: { GrupasID: null } }
      );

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
}

function registerRequirementsRoutes(app, col) {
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

  app.delete('/api/requirements/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const { deletedCount } = await col.requirements.deleteOne(idQuery(id));
      if (deletedCount === 0) return res.status(404).json({ error: "Requirement not found" });
      await col.reqTax.deleteMany({ ReqID: id });
      res.json({ success: true, id });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });
}

function registerEntityRoutes(app, col) {
  registerTaxonomyRoutes(app, col);
  registerMethodsRoutes(app, col);
  registerPapersRoutes(app, col);
  registerGroupsRoutes(app, col);
  registerRequirementsRoutes(app, col);
}

module.exports = { registerEntityRoutes };
