const mongoose = require('mongoose');

const paperSchema = new mongoose.Schema({
  Kods:        { type: String, required: true, unique: true },   // piem., "P-001"
  Nosaukums:   { type: String, required: true },
  Autori:      [{ type: String }],
  Gads:        { type: Number },
  URL:         { type: String, default: null }
});

module.exports = mongoose.model('Paper', paperSchema);