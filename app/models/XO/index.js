const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const attachments = {
  reference: { type: Schema.Types.ObjectId },
  type: { type: String, enum: ["file", "picture"] },
  description: { type: String, default: "" },
};

const shipmentStatus = {
  saleOrderNumber: [{ type: String, trim: true }],
  webOrderNumber: [{ type: String, trim: true }],
  subscriptionNumber: [{ type: String, trim: true }],
};

const SKUs = new Schema(
  {
    productName: { type: String },
    description: { type: String },
  },
  { _id: false }
);

const schema = new Schema(
  {
    xoNumber: { type: String, require: true, unique: true, trim: true },
    filePO: attachments,
    fileShipment: attachments,
    wipNumber: { type: String, trim: true },
    vendor: { type: String, require: true, trim: true },
    stockReady: { type: Number, default: 0 },
    projectId: { type: mongoose.SchemaTypes.ObjectId, ref: "projects" },
    shipmentStatus: shipmentStatus,
    SKUs: [SKUs],
    remark: { type: String, trim: true },
    isDeleted: { type: Number, default: 0 },
    createdBy: { type: String, required: true },
    updatedBy: { type: String, required: true },
  },
  {
    timestamps: { createdAt: "createdAt", updatedAt: "updatedAt" },
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
    id: false,
  }
);

const Model = mongoose.model("XO", schema, "xos");

module.exports = Model;
