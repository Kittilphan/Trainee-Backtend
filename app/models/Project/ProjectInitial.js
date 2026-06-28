const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const attachments = {
  reference: { type: Schema.Types.ObjectId, required: true },
  type: { type: String, enum: ["file", "picture"], required: true },
  description: { type: String, default: "" },
};

const schema = new Schema(
  {
    projectName: { type: String, required: true, trim: true },
    projectCode: { type: String , trim: true },
    description: { type: String , trim: true },
    scopeOfWork: { type: String , trim: true },
    outOfWork: { type: String , trim: true },
    remark: { type: String , trim: true },
    customerId: { type: mongoose.SchemaTypes.ObjectId, ref: "customers", required: true, default: null },
    customerIsTemp: { type: Number, default: 0 },
    state: { type: Number, default: 0 },
    pmProjectStatus: { type: Number },
    pmProjectRemark: { type: String , trim: true },
    pmProject: { type: mongoose.SchemaTypes.ObjectId, ref: "users" },
    presaleLeaders: [{ type: mongoose.SchemaTypes.ObjectId, ref: "users" }],
    cablingLeader: { type: mongoose.SchemaTypes.ObjectId, ref: "users" },
    dataCenterLeader: { type: mongoose.SchemaTypes.ObjectId, ref: "users" },
    presales: [{ type: mongoose.SchemaTypes.ObjectId, ref: "users" }],
    cabling: [{ type: mongoose.SchemaTypes.ObjectId, ref: "users" }],
    dataCenter: [{ type: mongoose.SchemaTypes.ObjectId, ref: "users" }],
    smg: { type: mongoose.SchemaTypes.ObjectId, ref: "users" },

    projectStartAt: { type: Date },
    projectEndAt: { type: Date },
    contractStartAt: { type: Date },
    contractEndAt: { type: Date },
    filePO: [attachments],
    fileQuotation: [attachments],
    fileOther: [attachments],
    presaleFileBom: [attachments],
    presaleFileTor: [attachments],
    saleOwner: { type: mongoose.SchemaTypes.ObjectId, ref: "users", required: true },
    createdBy: { type: String, default: null },
    lastUpdatedBy: { type: String, default: null },
    updatedBySaleAt: { type: Date, required: true },
    updatedBySaleName: { type: String, required: true },
    updatedByPresaleAt: { type: Date },
    updatedByPresaleName: { type: String },
    updatedByCablingAt: { type: Date },
    updatedByCablingName: { type: String },
    updatedByDataCenterAt: { type: Date },
    updatedByDataCenterName: { type: String },
  },
  {
    timestamps: { createdAt: "createdAt", updatedAt: "lastUpdatedAt" },
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
    id: false,
  }
);

const Model = mongoose.model("ProjectInitial", schema, "projects");

module.exports = Model;
