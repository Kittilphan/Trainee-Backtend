const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const attachments = {
  reference: { type: Schema.Types.ObjectId, required: true },
  type: { type: String, enum: ["file", "picture"], required: true },
  description: { type: String, default: "" },
};

const WIPSchema = new mongoose.Schema(
  {
    projectId: { type: mongoose.SchemaTypes.ObjectId, ref: "projects", required: true },
    status: { type: Number, default: 0 },
    wipNumber: { type: String, required: true, unique: true, trim: true },
    wipName: { type: String, trim: true },
    filePO: { type: String, trim: true },
    poChecked: { type: Number, default: 0 },
    xoChecked: { type: Number, default: 0 },
    percentageKickoff: { type: Number, default: 0 },
    percentageDelivery: { type: Number, default: 0 },
    percentageImplement: { type: Number, default: 0 },
    percentageDocDelivery: { type: Number, default: 0 },

    pmWIP: { type: mongoose.SchemaTypes.ObjectId, ref: "users", default: null },
    pmWIPType: { type: Number, default: null },

    engineerOwner: { type: mongoose.SchemaTypes.ObjectId, ref: "users", default: null },
    engineerConsult: [{ type: mongoose.SchemaTypes.ObjectId, ref: "users" }],
    engineerAdditional: [{ type: mongoose.SchemaTypes.ObjectId, ref: "users" }],

    cablingOwner: { type: mongoose.SchemaTypes.ObjectId, ref: "users", default: null },
    cablingConsult: [{ type: mongoose.SchemaTypes.ObjectId, ref: "users" }],
    cablingAdditional: [{ type: mongoose.SchemaTypes.ObjectId, ref: "users" }],

    datacenterOwner: { type: mongoose.SchemaTypes.ObjectId, ref: "users", default: null },
    datacenterConsult: [{ type: mongoose.SchemaTypes.ObjectId, ref: "users" }],
    datacenterAdditional: [{ type: mongoose.SchemaTypes.ObjectId, ref: "users" }],

    typeEngineer: [{ type: String, trim: true }],
    typeCabling: [{ type: String, trim: true }],
    typeDataCenter: [{ type: String, trim: true }],

    dateAssigned: { type: Date, default: Date.now },
    expectedCompleteDate: { type: Date },
    dateOnProject: { type: String, default: null, trim: true },
    requestSub: { type: Number, default: 0 },
    subDetail: { type: String, trim: true },

    engineerFileUAT: [attachments],
    engineerFileFinalDiagram: [attachments],
    engineerFileSignOffDocument: [attachments],
    engineerFileTrainingDocument: [attachments],
    engineerFileServiceReport: [attachments],

    cablingFileUAT: [attachments],
    cablingFileFinalDiagram: [attachments],
    cablingFileSignOffDocument: [attachments],
    cablingFileTrainingDocument: [attachments],
    cablingFileServiceReport: [attachments],

    dataCenterFileUAT: [attachments],
    dataCenterFileFinalDiagram: [attachments],
    dataCenterFileSignOffDocument: [attachments],
    dataCenterFileTrainingDocument: [attachments],
    dataCenterFileServiceReport: [attachments],

    projectManagerFileUAT: [attachments],
    projectManagerFileFinalDiagram: [attachments],
    projectManagerFileSignOffDocument: [attachments],
    projectManagerFileTrainingDocument: [attachments],
    projectManagerFileServiceReport: [attachments],

    saleFileDelivery: [attachments],
    engineerFileDelivery: [attachments],
    cablingFileDelivery: [attachments],
    dataCenterFileDelivery: [attachments],
    projectManagerFileDelivery: [attachments],

    offeredDetails: { type: String, trim: true },
    requireInternalKickoff: { type: Number, default: 0 },
    siteName: { type: String, trim: true },
    siteAddress: { type: String, trim: true },
    customerContactPerson: { type: String, trim: true },
    customerContactTel: { type: String, trim: true },
    dateTimeRequest: { type: Date },
    remark: { type: String, trim: true },

    saleOwner: { type: mongoose.SchemaTypes.ObjectId, ref: "users", require: true },

    createdAt: { type: Date, required: true },
    createdBy: { type: String, required: true, trim: true },
    lastUpdatedAt: { type: Date, required: true },
    lastUpdatedBy: { type: String, required: true, trim: true },
    updatedBySaleAt: { type: Date, required: true },
    updatedBySaleName: { type: String, required: true, trim: true },
    updatedByEngineerAt: { type: Date },
    updatedByEngineerName: { type: String, trim: true },
    updatedByCablingAt: { type: Date },
    updatedByCablingName: { type: String, trim: true },
    updatedByDatacenterAt: { type: Date },
    updatedByDatacenterName: { type: String, trim: true },
    updatedByProjectManagerAt: { type: Date },
    updatedByProjectManagerName: { type: String, trim: true },
    updatedEngineerAt: { type: Date },
    updatedEngineerBy: { type: String, trim: true },
    updatedCablingAt: { type: Date },
    updatedCablingBy: { type: String, trim: true },
    updatedDataCenterAt: { type: Date },
    updatedDataCenterBy: { type: String, trim: true },
  },
  {
    timestamps: { createdAt: "createdAt", updatedAt: "lastUpdatedAt" },
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
    id: false,
  }
);

const Model = mongoose.model("WIP", WIPSchema, "wips");

WIPSchema.virtual("wipId").get(function () {
  return this._id.toHexString();
});

module.exports = Model;
