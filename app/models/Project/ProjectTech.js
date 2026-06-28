const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const attachments = {
  reference: { type: Schema.Types.ObjectId, required: true },
  type: { type: String, enum: ["file", "picture"], required: true },
  description: { type: String, default: "" },
};

const schema = new Schema(
  {
    //
    presaleLeaders: [{ type: mongoose.SchemaTypes.ObjectId, ref: "users" }],
    cablingLeader: { type: mongoose.SchemaTypes.ObjectId, ref: "users" },
    dataCenterLeader: { type: mongoose.SchemaTypes.ObjectId, ref: "users" },
    presales: [{ type: mongoose.SchemaTypes.ObjectId, ref: "users" }],
    cabling: [{ type: mongoose.SchemaTypes.ObjectId, ref: "users" }],
    dataCenter: [{ type: mongoose.SchemaTypes.ObjectId, ref: "users" }],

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

    updatedByPresaleAt: { type: Date },
    updatedByPresaleName: { type: String },
    updatedByCablingAt: { type: Date },
    updatedByCablingName: { type: String },
    updatedByDataCenterAt: { type: Date },
    updatedByDataCenterName: { type: String },
  },
  {
    timestamps: { updatedAt: "lastUpdatedAt" },
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
    id: false,
  }
);

const Model = mongoose.model("ProjectTech", schema, "projects");

module.exports = Model;
