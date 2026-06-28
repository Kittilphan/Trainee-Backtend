const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const schema = new Schema(
  {
    username: { type: String, required: true },
    roles: { type: [String], required: true },
    endpoint: { type: String, required: true },
    info: { type: String, required: true },
    metaData: { type: Object, ref: "users", required: true },
  },
  {
    timestamps: { createdAt: "timestamp" },
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
    id: false,
  }
);

const Model = mongoose.model("ActivityLog", schema);

module.exports = Model;
