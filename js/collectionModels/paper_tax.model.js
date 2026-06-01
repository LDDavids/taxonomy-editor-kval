const paperTaxSchema = new mongoose.Schema({
  PaperID: { type: mongoose.Schema.Types.ObjectId, ref: 'Paper', required: true },
  TaxID:   { type: mongoose.Schema.Types.ObjectId, ref: 'Taxonomy', required: true }
});
paperTaxSchema.index({ PaperID: 1, TaxID: 1 }, { unique: true });