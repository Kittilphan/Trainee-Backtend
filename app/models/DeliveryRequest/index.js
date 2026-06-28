const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const deliveryFileSchema = new Schema({
  reference: { type: Schema.Types.ObjectId, required: true },
  type: { type: String, enum: ["file", "picture"], required: true },
  description: { type: String, default: "" },
  xo: { type: String, required: true },
});

const schema = new Schema(
  {
    projectId: { type: mongoose.SchemaTypes.ObjectId, ref: "projects", required: true, default: null },
    wipNumber: { type: String, trim: true },
    deliveryAt: { type: Date },
    implementation: { type: Number, default: 0 },
    status: {
      type: Number,
      default: 0,
      validate: {
        validator: function (value) {
          return value === 0 || (value >= 1 && value <= 3);
        },
        message: (props) => `${props.value} is not a valid status. Status should be between 1 and 3.`,
      },
    },
    fileDelivertReq: [deliveryFileSchema],
    expectCompleteAt: { type: Date },
    jobRequestDetail: { type: String, trim: true },
    customerId: { type: mongoose.SchemaTypes.ObjectId, ref: "customers", required: true, default: null },
    customerIsTemp: { type: Number, default: 0 },
    presale: { type: mongoose.SchemaTypes.ObjectId, ref: "users" },
    site: { type: String, trim: true },
    address: { type: String, trim: true },
    contactPerson: { type: String, trim: true },
    designated: { type: mongoose.SchemaTypes.ObjectId, ref: "users" },
    ccto: { type: mongoose.SchemaTypes.ObjectId, ref: "users" },
    remark: { type: String, trim: true },
    saleOwner: { type: String, required: true, lowercase: true, trim: true },
    xoNumbers: [{ type: String, trim: true }],
    allItemXo: [{ type: String, trim: true }],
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

schema.virtual("project", {
  ref: "Project",
  localField: "projectId",
  foreignField: "_id",
  justOne: true,
});

schema.virtual("customer", {
  ref: (doc) => (doc.customerIsTemp ? "CustomerTemp" : "Customer"),
  localField: "customerId",
  foreignField: "_id",
  justOne: true,
});

const DeliveryRequest = mongoose.model("DeliveryRequest", schema);

module.exports = DeliveryRequest;
