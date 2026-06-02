const mongoose = require('mongoose');

const methodSchema = new mongoose.Schema({
  Kods:        { type: String, required: true, unique: true },
  Nosaukums:   { type: String, required: true },
  Apraksts:    { type: String, default: '' },
  KodaPrefiks: { type: String, default: '' },
  ParentID:    { type: mongoose.Schema.Types.ObjectId, ref: 'Method', default: null },
  SortOrder:   { type: Number, default: 10 }
});

module.exports = mongoose.model('Method', methodSchema);
