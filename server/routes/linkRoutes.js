/**
 * linkRoutes.js — paper-taxonomy, paper-method un requirement-taxonomy saišu nomaiņa/nolasīšana.
 */

function registerLinkRoutes(app, col) {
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
}

module.exports = { registerLinkRoutes };
