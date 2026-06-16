const { MongoClient, ObjectId } = require('mongodb');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const URI     = process.env.MONGO_URI || "mongodb://localhost:27017";
const DB_NAME = process.env.DB_NAME || "Test1";
const DATA_DIR_NAME = process.env.SEED_DATA_DIR || process.argv[2] || "mongodb_data";
const DATA_DIR = path.join(__dirname, "..", "data", DATA_DIR_NAME);
const FORCE_SEED = process.env.FORCE_SEED === "true" || process.argv.includes("--force");

const entityCollections = [
  { name: "taxonomy",     file: "taxonomy.json"     },
  { name: "methods",      file: "methods.json"      },
  { name: "papers",       file: "papers.json"       },
  { name: "groups",       file: "groups.json"       },
  { name: "requirements", file: "requirements.json" },
];

const linkCollections = [
  { name: "paper_tax",    file: "paper_tax.json",    fields: { PaperID: "papers", TaxID: "taxonomy" } },
  { name: "req_tax",      file: "req_tax.json",      fields: { ReqID: "requirements", TaxID: "taxonomy" } },
  { name: "paper_method", file: "paper_method.json", fields: { PaperID: "papers", MethodID: "methods" } },
];

function readJson(file) {
  const filePath = path.join(DATA_DIR, file);
  if (!fs.existsSync(filePath)) return null;
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function stableObjectId(collection, legacyId) {
  return new ObjectId(crypto.createHash('md5').update(`${collection}:${legacyId}`).digest('hex').slice(0, 24));
}

function seedKey(item) {
  return item.ID || item.Kods;
}

function removeElementPrefixField(collectionName, item) {
  if (collectionName === "taxonomy" || collectionName === "methods" || collectionName === "groups") {
    delete item.KodaPrefiks;
  }
  return item;
}

async function seed() {
  const client = new MongoClient(URI);

  try {
    await client.connect();
    console.log(`Connected to MongoDB — DB: ${DB_NAME}`);
    console.log(`Seed data: ${DATA_DIR_NAME}\n`);
    const db = client.db(DB_NAME);
    const collectionNames = [
      ...entityCollections.map(collection => collection.name),
      ...linkCollections.map(collection => collection.name)
    ];
    const existingCounts = await Promise.all(
      collectionNames.map(async name => db.collection(name).countDocuments())
    );
    const existingTotal = existingCounts.reduce((sum, count) => sum + count, 0);

    if (existingTotal > 0 && !FORCE_SEED) {
      console.log(`Seed atcelts: datubāzē jau ir ${existingTotal} ieraksti.`);
      console.log("Ja tiešām gribi pārrakstīt datus, palaid ar FORCE_SEED=true.");
      return;
    }

    const maps = {};

    for (const { name, file } of entityCollections) {
      const data = readJson(file);
      if (!data) {
        console.warn(`  SKIP  ${name} — fails nav atrasts: ${path.join(DATA_DIR, file)}`);
        continue;
      }

      maps[name] = new Map(data.map(item => [seedKey(item), stableObjectId(name, seedKey(item))]));
    }

    for (const { name, file } of entityCollections) {
      const data = readJson(file);
      if (!data) continue;

      const normalized = data.map(item => {
        const { ID, ...rest } = item;
        const doc = removeElementPrefixField(name, {
          _id: maps[name].get(seedKey(item)),
          ...rest,
          Kods: item.Kods || ID
        });
        if (name === "taxonomy" && doc.ParentID) doc.ParentID = String(maps.taxonomy.get(doc.ParentID));
        if (name === "methods" && doc.ParentID) doc.ParentID = String(maps.methods.get(doc.ParentID));
        if (name === "requirements" && doc.GrupasID) doc.GrupasID = String(maps.groups.get(doc.GrupasID));
        return doc;
      });

      await db.collection(name).deleteMany({});
      if (normalized.length > 0) await db.collection(name).insertMany(normalized);

      console.log(`  OK    ${name} — ${normalized.length} ieraksti`);
    }

    for (const { name, file, fields } of linkCollections) {
      const data = readJson(file);
      if (!data) {
        console.warn(`  SKIP  ${name} — fails nav atrasts: ${path.join(DATA_DIR, file)}`);
        continue;
      }

      const normalized = data.map(item => {
        const doc = { ...item };
        Object.entries(fields).forEach(([field, collection]) => {
          doc[field] = String(maps[collection].get(item[field]) || item[field]);
        });
        return doc;
      });

      await db.collection(name).deleteMany({});
      if (normalized.length > 0) await db.collection(name).insertMany(normalized);

      console.log(`  OK    ${name} — ${normalized.length} ieraksti`);
    }

    console.log("\nSeeding pabeigts veiksmīgi!");
  } catch (err) {
    console.error("Kļūda seeding laikā:", err);
    process.exitCode = 1;
  } finally {
    await client.close();
  }
}

seed();
