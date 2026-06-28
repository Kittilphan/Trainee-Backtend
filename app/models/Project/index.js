const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const attachments = {
  reference: { type: Schema.Types.ObjectId, required: true },
  type: { type: String, enum: ["file", "picture"], required: true },
  description: { type: String, default: "" },
};

const schema = new Schema(
  {
    // sale
    projectName: { type: String, trim: true },
    projectCode: { type: String, trim: true },
    description: { type: String, trim: true },
    scopeOfWork: { type: String, trim: true },
    outOfWork: { type: String, trim: true },
    remark: { type: String, trim: true },
    customerId: { type: mongoose.SchemaTypes.ObjectId, ref: "customers", default: null },
    customerIsTemp: { type: Number, default: 0 },
    state: { type: Number, default: 0 },
    pmProjectStatus: { type: Number },
    pmProjectRemark: { type: String, trim: true },
    pmProject: { type: mongoose.SchemaTypes.ObjectId, ref: "users" },
    presaleLeaders: [{ type: mongoose.SchemaTypes.ObjectId, ref: "users" }],
    cablingLeader: { type: mongoose.SchemaTypes.ObjectId, ref: "users" },
    dataCenterLeader: { type: mongoose.SchemaTypes.ObjectId, ref: "users" },
    projectStartAt: { type: Date },
    projectEndAt: { type: Date },
    contractStartAt: { type: Date },
    contractEndAt: { type: Date },
    filePO: [attachments],
    fileQuotation: [attachments],
    fileOther: [attachments],

    presales: [{ type: mongoose.SchemaTypes.ObjectId, ref: "users" }],
    cabling: [{ type: mongoose.SchemaTypes.ObjectId, ref: "users" }],
    dataCenter: [{ type: mongoose.SchemaTypes.ObjectId, ref: "users" }],

    smg: { type: mongoose.SchemaTypes.ObjectId, ref: "users" },

    //presale
    presaleRackSpaceChecked: { type: Number, default: 0 },
    presalePowerConsumptionChecked: { type: Number, default: 0 },
    presalePlugTypeChecked: { type: Number, default: 0 },
    presaleCableConnectorTypeChecked: { type: Number, default: 0 },
    presaleRequestSubChecked: { type: Number, default: 0 },
    presaleSurveyInfoChecked: { type: Number, default: 0 },
    presaleRackSpaceInfo: { type: String, trim: true },
    presalePowerConsumptionInfo: { type: String, trim: true },
    presalePlugTypeInfo: { type: String, trim: true },
    presaleCableConnectorTypeInfo: { type: String, trim: true },
    presaleRequestSubInfo: { type: String, trim: true },
    presaleSurveyInfoInfo: { type: String, trim: true },
    presaleFileDiagram: [attachments],
    presaleSurveyPicture: [attachments],
    presaleFileBom: [attachments],
    presaleFileConfig: [attachments],
    presaleFileTor: [attachments],
    presaleFileComply: [attachments],
    presaleFilePresentation: [attachments],
    presaleFileProposal: [attachments],
    presaleFilePoc: [attachments],
    presaleFileFloorPlan: [attachments],

    //cabling
    cablingRackSpaceChecked: { type: Number, default: 0 },
    cablingPowerConsumptionChecked: { type: Number, default: 0 },
    cablingPlugTypeChecked: { type: Number, default: 0 },
    cablingCableConnectorTypeChecked: { type: Number, default: 0 },
    cablingRequestSubChecked: { type: Number, default: 0 },
    cablingSurveyInfoChecked: { type: Number, default: 0 },
    cablingRackSpaceInfo: { type: String, trim: true },
    cablingPowerConsumptionInfo: { type: String, trim: true },
    cablingPlugTypeInfo: { type: String, trim: true },
    cablingCableConnectorTypeInfo: { type: String, trim: true },
    cablingRequestSubInfo: { type: String, trim: true },
    cablingSurveyInfoInfo: { type: String, trim: true },
    cablingFileDiagram: [attachments],
    cablingSurveyPicture: [attachments],
    cablingFileBom: [attachments],
    cablingFileConfig: [attachments],
    cablingFileTor: [attachments],
    cablingFileComply: [attachments],
    cablingFilePresentation: [attachments],
    cablingFileProposal: [attachments],
    cablingFilePoc: [attachments],
    cablingFileFloorPlan: [attachments],

    //dataCenter
    dataCenterRackSpaceChecked: { type: Number, default: 0 },
    dataCenterPowerConsumptionChecked: { type: Number, default: 0 },
    dataCenterPlugTypeChecked: { type: Number, default: 0 },
    dataCenterCableConnectorTypeChecked: { type: Number, default: 0 },
    dataCenterRequestSubChecked: { type: Number, default: 0 },
    dataCenterSurveyInfoChecked: { type: Number, default: 0 },
    dataCenterRackSpaceInfo: { type: String, trim: true },
    dataCenterPowerConsumptionInfo: { type: String, trim: true },
    dataCenterPlugTypeInfo: { type: String, trim: true },
    dataCenterCableConnectorTypeInfo: { type: String, trim: true },
    dataCenterRequestSubInfo: { type: String, trim: true },
    dataCenterSurveyInfoInfo: { type: String, trim: true },
    dataCenterFileDiagram: [attachments],
    dataCenterSurveyPicture: [attachments],
    dataCenterFileBom: [attachments],
    dataCenterFileConfig: [attachments],
    dataCenterFileTor: [attachments],
    dataCenterFileComply: [attachments],
    dataCenterFilePresentation: [attachments],
    dataCenterFileProposal: [attachments],
    dataCenterFilePoc: [attachments],
    dataCenterFileFloorPlan: [attachments],

    saleOwner: { type: mongoose.SchemaTypes.ObjectId, ref: "users", require: true },

    createdAt: { type: Date, required: true },
    createdBy: { type: String, required: true },
    updatedBySaleAt: { type: Date, required: true },
    updatedBySaleName: { type: String, required: true },
    updatedByPresaleAt: { type: Date },
    updatedByPresaleName: { type: String },
    updatedByCablingAt: { type: Date },
    updatedByCablingName: { type: String },
    updatedByDataCenterAt: { type: Date },
    updatedByDataCenterName: { type: String },
    lastUpdatedAt: { type: Date, required: true },
    lastUpdatedBy: { type: String, required: true },
  },
  {
    timestamps: { createdAt: "createdAt", updatedAt: "lastUpdatedAt" },
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
    id: false,
  }
);

schema.virtual("customer", {
  ref: function () {
    return this.customerIsTemp === 1 ? "CustomerTemp" : "Customer";
  },
  localField: "customerId",
  foreignField: "_id",
  justOne: true,
});

schema.virtual("countWIPs", { ref: "WIP", localField: "_id", foreignField: "projectId", count: true });

const Model = mongoose.model("Project", schema);

module.exports = Model;
