/**
 * importExportRoutes.js — datubāzes kolekciju eksportēšana, importēšana un validācija.
 */

const {
  restoreObjectIds,
  toMongoExportLines,
  getImportCollectionData,
  validateCollectionImport,
  normalizeImportDoc
} = require('../utils/importExportUtils');

function registerImportExportRoutes(app, exportCollections, exportCollectionNames, dbName) {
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
        database: dbName,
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
        const docs = collections[name].map(normalizeImportDoc).map(restoreObjectIds);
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
        return res.status(400).json({ error: `Import payload must contain array for collection ${collection}` });
      }

      const validationErrors = validateCollectionImport(collection, data);
      if (validationErrors.length > 0) {
        return res.status(400).json({
          error: "Import file does not match expected collection structure.",
          details: validationErrors.slice(0, 1),
          errorCount: validationErrors.length
        });
      }

      const docs = data.map(normalizeImportDoc).map(restoreObjectIds);
      await exportCollections[collection].deleteMany({});
      if (docs.length > 0) await exportCollections[collection].insertMany(docs);
      res.json({ success: true, imported: { [collection]: docs.length } });
    } catch (err) {
      console.error("Collection import failed:", err);
      res.status(500).json({ error: err.message });
    }
  });
}

module.exports = { registerImportExportRoutes };
