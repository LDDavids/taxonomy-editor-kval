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
  const db = client.db('EVRP_Taxonomy');

  // --- API ROUTES ---

  // 1. GET all data (Exposes split taxonomy and methods arrays)
  app.get('/api/data', async (req, res) => {
    try {
      const taxonomy = await db.collection('taxonomy').find({}).toArray();
      const methods = await db.collection('methods').find({}).toArray();
      const papers = await db.collection('papers').find({}).toArray();
      const requirements = await db.collection('requirements').find({}).toArray();
      const paperTaxonomy = await db.collection('paper_taxonomy').find({}).toArray();
      const requirementTaxonomy = await db.collection('requirement_taxonomy').find({}).toArray();

      res.json({
        taxonomy,
        methods,
        papers,
        requirements,
        paperTaxonomy,
        requirementTaxonomy
      });
    } catch (err) {
      console.error("Error fetching data:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // 2. GET all requirements
  app.get('/api/requirements', async (req, res) => {
    try {
      const requirements = await db.collection('requirements').find({}).toArray();
      res.json(requirements);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // 3. CREATE a requirement
  app.post('/api/requirements', async (req, res) => {
    try {
      const newReq = req.body;
      if (!newReq.id) {
        return res.status(400).json({ error: "id is required" });
      }
      await db.collection('requirements').insertOne(newReq);
      res.status(201).json(newReq);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // 4. DELETE a requirement
  app.delete('/api/requirements/:id', async (req, res) => {
    try {
      const id = req.params.id;
      await db.collection('requirements').deleteOne({ id });
      await db.collection('requirement_taxonomy').deleteMany({ reqId: id });
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.listen(PORT, () => {
    console.log(`Express API Server is running at http://localhost:${PORT}`);
  });
}

start().catch(console.dir);