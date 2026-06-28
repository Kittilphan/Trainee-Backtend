const XOModel = require("../../models/XO");
const File = require("../../models/File");
const Project = require("../../models/Project");
const debug = require("debug")("dcsapp:controller:project");
const { payloadVerify } = require("../DataHelper");
const { processFilters } = require("../ProcessFilters");
const { default: mongoose } = require("mongoose");

const list = async (props = {}) => {
  const defaultFields = {
    xoId: 1,
    xoNumber: 1,
    vendor: 1,
    stockReady: 1,
    shipmentStatus: 1,
    "filePO.remark": 1,
    "fileShipment.originalName": 1,
    "fileShipment._id": 1,
    updatedBy: 1,
    updatedAt: 1,
    createdBy: 1,
    createdAt: 1,
  };

  const { fields = defaultFields, page, limit = 12, filter = [], query } = props;
  let queryObject = processFilters(filter);

  try {
    const aggregationPipeline = [
      { $match: { isDeleted: 0 } },
      {
        $lookup: {
          from: "files",
          localField: "filePO.reference",
          foreignField: "_id",
          as: "filePO",
        },
      },
      { $unwind: { path: "$filePO", preserveNullAndEmptyArrays: true } },
      { $match: queryObject },

      ...(query
        ? [
            {
              $match: {
                $or: [
                  { xoNumber: { $regex: query, $options: "i" } },
                  { wipNumber: { $regex: query, $options: "i" } },
                  { vendor: { $regex: query, $options: "i" } },
                  { createdBy: { $regex: query, $options: "i" } },
                  { "filePO.remark": { $regex: query, $options: "i" } },
                  { "shipmentStatus.saleOrderNumber": { $elemMatch: { $regex: query, $options: "i" } } },
                  { "shipmentStatus.webOrderNumber": { $elemMatch: { $regex: query, $options: "i" } } },
                  { "shipmentStatus.subscriptionNumber": { $elemMatch: { $regex: query, $options: "i" } } },
                ],
              },
            },
          ]
        : []),

      {
        $lookup: {
          from: "files",
          localField: "fileShipment.reference",
          foreignField: "_id",
          as: "fileShipment",
        },
      },

      { $unwind: { path: "$fileShipment", preserveNullAndEmptyArrays: true } },

      { $project: fields },
      { $sort: { updatedAt: -1 } },

      ...(page ? [{ $skip: (page - 1) * limit }, { $limit: limit }] : []),
    ];

    const xos = await XOModel.aggregate(aggregationPipeline);

    const total = await XOModel.countDocuments(queryObject);

    return {
      total,
      xos,
    };
  } catch (error) {
    throw error;
  }
};

const getById = async (id) => {
  if (!id) {
    throw new Error("Invalid Id");
  }

  try {
    const xo = await XOModel.findById(id);
    if (!xo) {
      throw new Error("Not Found: XO not found");
    }
    return xo;
  } catch (err) {
    throw new Error(err);
  }
};

const getItemById = async (id) => {
  if (!id) {
    throw new Error("Invalid Id");
  }

  try {
    const objectId = mongoose.Types.ObjectId.isValid(id) ? new mongoose.Types.ObjectId(id) : null;

    const { SKUs } = await XOModel.findOne(
      {
        $or: [{ _id: objectId }, { xoNumber: id }],
      },
      "SKUs"
    );
    if (!SKUs) {
      throw new Error("Not Found: SKUs not found");
    }
    return SKUs;
  } catch (err) {
    throw new Error(err);
  }
};

const validate = async (xoNumber, sale) => {
  try {
    if (!xoNumber || xoNumber === "undefined") {
      throw new Error("Not Found: XO not found");
    }

    const xo = await XOModel.findOne({ xoNumber, isDeleted: 0 });
    //how to handle if delete

    if (!xo) {
      throw new Error("Not Found: XO not found");
    }

    if (xo.createdBy !== sale) {
      throw new Error(`Bad Request: Sale is incorrect.\n XO:${xoNumber} Sale Owner is ${xo.createdBy}`);
    }

    return xo;
  } catch (err) {
    throw new Error(err.message || "Error during validation");
  }
};

// didnt use now
const createAndUpdate = async (payload, actionBy, userRole, userId) => {
  debug(`XO.create() payload=%o`, payload);
  payloadVerify(payload);

  const project = await Project.findById(payload.projectId);

  if (userRole.includes("sale") && project.saleOwner != userId) {
    throw new Error("Unauthorized update attempt");
  }

  const { xoId, xoNumber, filePO, wipNumber, vendor, projectId, isDeleted } = payload;

  const commonFields = {
    xoNumber,
    filePO,
    wipNumber,
    vendor,
    projectId,
    isDeleted,
    updatedAt: new Date(),
    updatedBy: actionBy,
  };

  try {
    if (xoId) {
      const updatedXO = await XOModel.findByIdAndUpdate(xoId, commonFields, { new: true });
      return updatedXO;
    } else {
      const existingXO = await XOModel.findOne({ xoNumber });
      if (existingXO) {
        return existingXO;
      }
      const newXO = new XOModel({ ...commonFields, createdBy: actionBy, createdAt: new Date() });
      return await newXO.save();
    }
  } catch (err) {
    throw new Error(`Error saving XO: ${err.message}`);
  }
};

const updateById = async (id, payload, actionBy) => {
  debug(`XO.updateStatus() payload=%o`, payload);
  payloadVerify(payload);

  if (typeof payload.shipmentStatus === "string") payload.shipmentStatus = JSON.parse(payload.shipmentStatus);

  const {
    xoNumber,
    filePO,
    wipNumber,
    vendor,
    stockReady,
    shipmentStatus,
    remark,
    SKUs,

    fileDirectory,
    fileOriginalName,
    fileName,
  } = payload;

  try {
    let fileShipment = null;

    if (fileDirectory && fileOriginalName && fileName) {
      const newFile = new File({
        fileName,
        originalName: fileOriginalName,
        type: "shipment",
        locationDirectory: fileDirectory,
        uploadedBy: actionBy,
        updatedBy: actionBy,
      });
      const savedFile = await newFile.save();

      fileShipment = {
        reference: savedFile._id,
        type: "file",
        description: savedFile.originalName,
      };
    }

    const xoPayload = {
      xoNumber,
      filePO,
      wipNumber,
      vendor,
      stockReady,
      shipmentStatus,
      remark,
      SKUs,
      updatedBy: actionBy,
    };

    if (fileShipment !== null) {
      xoPayload.fileShipment = fileShipment;
    }

    const xo = await XOModel.findByIdAndUpdate(id, xoPayload, { new: true });

    if (!xo) {
      throw new Error("XO not found");
    }
    return xo;
  } catch (err) {
    throw new Error(err.message || "Error updating XO");
  }
};

module.exports = {
  list,
  getById,
  getItemById,
  validate,
  createAndUpdate,
  updateById,
};
