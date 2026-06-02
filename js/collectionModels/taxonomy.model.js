const mongoose = require('mongoose');

const taxonomySchema = new mongoose.Schema({
  // _id tiek ģenerēts automātiski kā ObjectId
  Kods:        { type: String, required: true, unique: true },   // lietotāja redzamais ID
  Nosaukums:   { type: String, required: true },
  Apraksts:    { type: String, default: '' },
  KodaPrefiks: { type: String, default: '' },
  ParentID:    { type: mongoose.Schema.Types.ObjectId, ref: 'Taxonomy', default: null },
  SortOrder:   { type: Number, default: 10 }
});

module.exports = mongoose.model('Taxonomy', taxonomySchema);
