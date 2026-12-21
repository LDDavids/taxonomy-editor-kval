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
app.use((error, req, res, next) => {
  if (req.path !== '/Projects/api/shared/resolve') return next(error);
  // An invalid capability request must not be echoed or logged by the generic JSON error handler.
  return res.set('Cache-Control', 'no-store').status(404)
    .json({ detail: 'This viewing link is invalid or has been revoked.' });
});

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
  // Keep the old navigation targets pointing to the project list while serving the classic UI separately.
  app.get(['/', '/Home', '/Home/index.html'], (_req, res) => res.redirect('/Projects/'));
  app.use('/Classic', express.static(path.join(APP_ROOT, 'views', 'Home')));

  if (process.env.EXPLORER_SERVICE_URL) {
    const explorerOrigin = new URL(process.env.EXPLORER_SERVICE_URL).origin;
    // Preserve the familiar entry point while FastAPI serves the Vue build and examples.
    app.get('/Projects', (req, res, next) => {
      if (req.path.endsWith('/')) return next();
      res.redirect('/Projects/');
    });
    app.use('/Projects', async (req, res) => {
      const currentUser = req.path === '/api/users/me';
      const projectList = req.path === '/api/projects';
      const projectDetail = /^\/api\/projects\/[a-f0-9-]{36}$/i.test(req.path);
      const projectShare = /^\/api\/projects\/[a-f0-9-]{36}\/share$/i.test(req.path);
      const adminUserList = req.path === '/api/admin/users';
      const adminUserDetail = /^\/api\/admin\/users\/[a-f0-9]{64}$/.test(req.path);
      const sharedLookup = req.path === '/api/shared/resolve';
      const writesProject = (projectList && req.method === 'POST') || (projectDetail && req.method === 'PUT');
      const deletesProject = projectDetail && req.method === 'DELETE';
      const changesShare = projectShare && (req.method === 'POST' || req.method === 'DELETE');
      const hasBody = writesProject || (sharedLookup && req.method === 'POST');
      const revokesUser = adminUserDetail && req.method === 'DELETE';
      if (req.method !== 'GET' && req.method !== 'HEAD' && !hasBody && !deletesProject && !changesShare && !revokesUser &&
          !(currentUser && req.method === 'PUT')) {
        return res.sendStatus(405);
      }
      const accountRoute = currentUser || projectList || projectDetail || projectShare || adminUserList || adminUserDetail;
      const headers = {};
      if (accountRoute || sharedLookup) res.set('Cache-Control', 'no-store');
      if (accountRoute) {
        const authorization = req.get('Authorization');
        if (authorization) headers.Authorization = authorization;
      }
      if (hasBody) {
        if (!req.is('application/json')) return res.sendStatus(415);
        headers['Content-Type'] = 'application/json';
      }
      try {
        const upstream = await fetch(explorerOrigin + req.url, {
          method: req.method,
          headers,
          body: hasBody ? JSON.stringify(req.body) : undefined,
          redirect: 'manual',
          signal: AbortSignal.timeout(15000)
        });
        for (const header of ['content-type', 'cache-control', 'www-authenticate']) {
          const value = upstream.headers.get(header);
          if (value) res.set(header, value);
        }
        const body = await upstream.arrayBuffer();
        res.status(upstream.status).send(Buffer.from(body));
      } catch (error) {
        console.error('Project Explorer request failed:', error);
        res.status(502).send('Project Explorer is unavailable. Try refreshing in a moment.');
      }
    });
  }

  ["Groups", "Methods", "Papers", "Requirements", "Taxonomy", "LLMTest", "Projects"].forEach(viewDir => {
    app.use(`/${viewDir}`, express.static(path.join(APP_ROOT, 'views', viewDir)));
  });
  app.use(express.static(APP_ROOT));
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
