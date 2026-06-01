const paperReqSchema = new mongoose.Schema({
  PaperID: { type: mongoose.Schema.Types.ObjectId, ref: 'Paper', required: true },
  ReqID:   { type: mongoose.Schema.Types.ObjectId, ref: 'Requirement', required: true }
});
paperReqSchema.index({ PaperID: 1, ReqID: 1 }, { unique: true });
