/*
* index.js – Express servera startēšanas fails.
*/

const express = require('express');
const cors = require('cors');
const { MongoClient } = require('mongodb');
const path = require('path');
const { registerAiRoutes } = require('./routes/aiRoutes');
const { registerImportExportRoutes } = require('./routes/importExportRoutes');
const { registerDataRoutes } = require('./routes/dataRoutes');
const { registerEntityRoutes } = require('./routes/entityRoutes');
const { registerLinkRoutes } = require('./routes/linkRoutes');

const app = express();
const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017";
const DB_NAME = process.env.DB_NAME || "Test1";
const APP_ROOT = path.join(__dirname, '..');

app.use(cors());
app.use(express.json({ limit: '50mb' }));

const client = new MongoClient(MONGO_URI);

function getCollections(db) {
  return {
    taxonomy:     db.collection('taxonomy'),
    methods:      db.collection('methods'),
    papers:       db.collection('papers'),
    groups:       db.collection('groups'),
    requirements: db.collection('requirements'),
    paperTax:     db.collection('paper_tax'),
    paperMethod:  db.collection('paper_method'),
    reqTax:       db.collection('req_tax'),
  };
}

function getExportCollections(col) {
  return {
    taxonomy: col.taxonomy,
    methods: col.methods,
    papers: col.papers,
    groups: col.groups,
    requirements: col.requirements,
    paper_tax: col.paperTax,
    paper_method: col.paperMethod,
    req_tax: col.reqTax,
  };
}

function registerStaticRoutes() {
  ["Data", "Groups", "Methods", "Papers", "Requirements", "Taxonomy", "Home", "LLMTest"].forEach(viewDir => {
    app.use(`/${viewDir}`, express.static(path.join(APP_ROOT, 'views', viewDir)));
  });
  app.use(express.static(APP_ROOT));
  app.get('/', (req, res) => {
    res.sendFile(path.join(APP_ROOT, 'views', 'Home', 'index.html'));
  });
}

async function start() {
  await client.connect();
  console.log("Connected to MongoDB server successfully.");

  const db = client.db(DB_NAME);
  const col = getCollections(db);
  const exportCollections = getExportCollections(col);
  const exportCollectionNames = Object.keys(exportCollections);

  registerAiRoutes(app, col);
  registerImportExportRoutes(app, exportCollections, exportCollectionNames, DB_NAME);
  registerDataRoutes(app, col);
  registerEntityRoutes(app, col);
  registerLinkRoutes(app, col);
  app.use('/api', (req, res) => {
    res.status(404).json({ error: `API route not found: ${req.method} ${req.originalUrl}` });
  });
  registerStaticRoutes();

  app.listen(PORT, () => {
    console.log(`Express API Server is running at http://localhost:${PORT}`);
  });
}

start().catch(console.dir);
