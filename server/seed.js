const { MongoClient } = require('mongodb');
const fs = require('fs');
const path = require('path');

// Helper to determine if an ID belongs to Solution Methods
function isSolutionMethodId(tid) {
  return typeof tid === "string" && (tid === "SM" || tid.startsWith("SM"));
}

function parseDataFile() {
  const filePath = path.join(__dirname, '../data/data.js');
  const fileContent = fs.readFileSync(filePath, 'utf8');

  // We compile the data file in a clean CommonJS context to extract the variables
  const sandbox = {};
  const executable = fileContent + `
    module.exports = { TAXONOMY, PAPERS, REQUIREMENTS, PAPER_TAXONOMY, REQUIREMENT_TAXONOMY };
  `;
  
  const m = new module.constructor();
  m._compile(executable, filePath);
  return m.exports;
}

async function seed() {
  const data = parseDataFile();
  const uri = "mongodb://localhost:27017";
  const client = new MongoClient(uri);

  try {
    await client.connect();
    console.log("Connected to MongoDB server successfully.");
    const db = client.db('EVRP_Taxonomy');

    // Clean existing database state
    await db.collection('taxonomy').deleteMany({});
    await db.collection('methods').deleteMany({});
    await db.collection('papers').deleteMany({});
    await db.collection('requirements').deleteMany({});
    await db.collection('paper_taxonomy').deleteMany({});
    await db.collection('requirement_taxonomy').deleteMany({});
    console.log("Cleared all existing database collections.");

    // Split taxonomy items and methods items
    const taxonomyItems = data.TAXONOMY.filter(item => !isSolutionMethodId(item.id));
    const methodItems = data.TAXONOMY.filter(item => isSolutionMethodId(item.id));

    // Seed split collections
    if (taxonomyItems.length) {
      await db.collection('taxonomy').insertMany(taxonomyItems);
      console.log(`Seeded ${taxonomyItems.length} taxonomy item(s).`);
    }
    if (methodItems.length) {
      await db.collection('methods').insertMany(methodItems);
      console.log(`Seeded ${methodItems.length} solution method(s).`);
    }

    // Seed other collections
    if (data.PAPERS.length) {
      await db.collection('papers').insertMany(data.PAPERS);
      console.log(`Seeded ${data.PAPERS.length} paper(s).`);
    }
    if (data.REQUIREMENTS.length) {
      await db.collection('requirements').insertMany(data.REQUIREMENTS);
      console.log(`Seeded ${data.REQUIREMENTS.length} requirement(s).`);
    }
    if (data.PAPER_TAXONOMY.length) {
      await db.collection('paper_taxonomy').insertMany(data.PAPER_TAXONOMY);
      console.log(`Seeded ${data.PAPER_TAXONOMY.length} paper-taxonomy link(s).`);
    }
    if (data.REQUIREMENT_TAXONOMY.length) {
      await db.collection('requirement_taxonomy').insertMany(data.REQUIREMENT_TAXONOMY);
      console.log(`Seeded ${data.REQUIREMENT_TAXONOMY.length} requirement-taxonomy link(s).`);
    }

    console.log("\nDatabase seeding completed successfully!");
  } catch (err) {
    console.error("Error during seeding:", err);
  } finally {
    await client.close();
  }
}

seed();
