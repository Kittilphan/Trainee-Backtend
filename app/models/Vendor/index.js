const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const schema = new Schema(
  {
    name: { type: String, required: true, unique: true, lowercase: true, trim: true },
    createdBy: { type: String },
    updatedBy: { type: String },
  },
  {
    timestamps: { createdAt: "createdAt", updatedAt: "updatedAt" },
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
    id: false,
  }
);

const Model = mongoose.model("Vendor", schema);

module.exports = Model;
