const reqTaxSchema = new mongoose.Schema({
  ReqID:  { type: mongoose.Schema.Types.ObjectId, ref: 'Requirement', required: true },
  TaxID:  { type: mongoose.Schema.Types.ObjectId, ref: 'Taxonomy', required: true }
});