const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const schema = new Schema(
  {
    fileName: { type: String, required: true },
    originalName: { type: String, required: true },
    type: { type: String, required: true },
    locationNode: { type: String },
    locationDirectory: { type: String, required: true },
    remark: { type: String, trim: true },
    revision: { type: Number },
    projectId: { type: mongoose.SchemaTypes.ObjectId, ref: "projects" },
    wipId: { type: mongoose.SchemaTypes.ObjectId, ref: "wips" },
    isDeleted: { type: Number, default: 0 },
    uploadedBy: { type: String, required: true },
  },
  {
    timestamps: { createdAt: "uploadedAt" },
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
    id: false,
  }
);

schema.virtual("attachmentType").get(function () {
  return "file";
});

const Model = mongoose.model("File", schema);

module.exports = Model;
