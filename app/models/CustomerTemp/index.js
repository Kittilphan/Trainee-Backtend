const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const schema = new Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    isTemp: { type: Number, default: 1 },
    alias: { type: String, default: null, trim: true  },
    locations: { type: Array, default: [] },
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

const Model = mongoose.model("CustomerTemp", schema, "customers");

module.exports = Model;
