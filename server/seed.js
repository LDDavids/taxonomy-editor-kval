/**
 * seed.js — Datu sākotnējā ielādēšana MongoDB datubāzē.
 * Izveido savienojumu ar MongoDB, iztīra kolekcijas un ielādē datus no JSON failiem.
 * Palaiž ar `node seed.js` server mapē.
 * Pārliecinies, ka MongoDB serveris ir palaists un datubāze ir savienota index.js failā.
 */

const { MongoClient } = require('mongodb');
const fs = require('fs');
const path = require('path');

const URI     = "mongodb://localhost:27017";
const DB_NAME = "Test1";
const DATA_DIR = path.join(__dirname, "..", "data", "mongodb_data");

// Kolekcija → JSON fails
const collections = [
  { name: "taxonomy",     file: "taxonomy.json"     },
  { name: "methods",      file: "methods.json"      },
  { name: "papers",       file: "papers.json"       },
  { name: "groups",       file: "groups.json"       },
  { name: "requirements", file: "requirements.json" },
  { name: "paper_tax",    file: "paper_tax.json"    },
  { name: "method_tax",   file: "method_tax.json"   },
  { name: "req_tax",      file: "req_tax.json"      },
];

async function seed() {
  const client = new MongoClient(URI);

  try {
    await client.connect();
    console.log(`Connected to MongoDB — DB: ${DB_NAME}\n`);
    const db = client.db(DB_NAME);

    for (const { name, file } of collections) {
      const filePath = path.join(DATA_DIR, file);

      // Pārbauda vai fails eksistē
      if (!fs.existsSync(filePath)) {
        console.warn(`  SKIP  ${name} — fails nav atrasts: ${filePath}`);
        continue;
      }

      const data = JSON.parse(fs.readFileSync(filePath, "utf8"));

      // Iztīra kolekciju
      await db.collection(name).deleteMany({});

      // Aizpilda ar jauniem datiem
      if (data.length > 0) {
        await db.collection(name).insertMany(data);
      }

      console.log(`  OK    ${name} — ${data.length} ieraksti`);
    }

    console.log("\nSeeding pabeigts veiksmīgi!");
  } catch (err) {
    console.error("Kļūda seeding laikā:", err);
  } finally {
    await client.close();
  }
}

seed();