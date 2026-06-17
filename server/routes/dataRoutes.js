/**
 * dataRoutes.js — sagatavo pilno /api/data atbildi ar pārtulkotām saitēm un klienta ID.
 */

const {
  toClient,
  toElementClient,
  toGroupClient,
  buildLegacyIdMap,
  translateId,
  translateLinks
} = require('../utils/clientTransforms');

function registerDataRoutes(app, col) {
  app.get('/api/data', async (req, res) => {
    try {
      const [taxonomyRaw, methodsRaw, papersRaw, groupsRaw, requirementsRaw,
             paperTaxRaw, paperMethodRaw, reqTaxRaw] =
        await Promise.all([
          col.taxonomy.find({}).toArray(),
          col.methods.find({}).toArray(),
          col.papers.find({}).toArray(),
          col.groups.find({}).toArray(),
          col.requirements.find({}).toArray(),
          col.paperTax.find({}).toArray(),
          col.paperMethod.find({}).toArray(),
          col.reqTax.find({}).toArray(),
        ]);

      const taxonomy = taxonomyRaw.map(d => ({ ...toElementClient(d), _legacyId: d.ID }));
      const methods = methodsRaw.map(d => ({ ...toElementClient(d), _legacyId: d.ID }));
      const papers = papersRaw.map(d => ({ ...toClient(d), _legacyId: d.ID }));
      const groups = groupsRaw.map(d => ({ ...toGroupClient(d), _legacyId: d.ID }));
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
      const reqTax = translateLinks(reqTaxRaw, { ReqID: reqMap, TaxID: taxMap });

      res.json({ taxonomy, methods, papers, groups, requirements,
                 paperTax, paperMethod, reqTax });
    } catch (err) {
      console.error("Error fetching data:", err);
      res.status(500).json({ error: err.message });
    }
  });
}

module.exports = { registerDataRoutes };
