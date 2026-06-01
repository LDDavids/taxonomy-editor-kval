const mongoose = require('mongoose');

const groupSchema = new mongoose.Schema({
  Kods:        { type: String, required: true, unique: true },   // piem., "GRP-1"
  Nosaukums:   { type: String, required: true },
  Apraksts:    { type: String, default: '' }
});

module.exports = mongoose.model('Group', groupSchema);