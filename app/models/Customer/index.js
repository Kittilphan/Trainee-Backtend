const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const schema = new Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    accNumber: { type: String, default: null, trim: true },
    contact: {
      phone: { type: String, trim: true },
      fax: { type: String, trim: true },
      email: { type: String, trim: true },
      website: { type: String, trim: true },
    },
    alias: { type: String, default: null, trim: true },
    locations: { type: Array, default: [] },
    isTemp: { type: Number, default: 0 },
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

schema.virtual("countProjects", { ref: "Project", localField: "_id", foreignField: "customerId", count: true });

const Model = mongoose.model("Customer", schema);

module.exports = Model;
