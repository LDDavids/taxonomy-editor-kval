const mongoose = require('mongoose');

const groupSchema = new mongoose.Schema({
  Kods:        { type: String, required: true, unique: true },   // piem., "GRP-1"
  Nosaukums:   { type: String, required: true },
  Apraksts:    { type: String, default: '' },
  KodaPrefikss: { type: String, default: '' },
  SortOrder:  { type: Number, default: 10 }
});

module.exports = mongoose.model('Group', groupSchema);