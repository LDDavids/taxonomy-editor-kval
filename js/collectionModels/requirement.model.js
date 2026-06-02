const mongoose = require('mongoose');

const requirementSchema = new mongoose.Schema({
  Kods:        { type: String, required: true, unique: true },
  Apraksts:    { type: String, required: true },
  GrupasID:    { type: mongoose.Schema.Types.ObjectId, ref: 'Group', default: null },
  SortOrder:  { type: Number, default: 10 }
});

module.exports = mongoose.model('Requirement', requirementSchema);