const paperMethodSchema = new mongoose.Schema({
  PaperID:  { type: mongoose.Schema.Types.ObjectId, ref: 'Paper', required: true },
  MethodID: { type: mongoose.Schema.Types.ObjectId, ref: 'Method', required: true }
});