const mongoose = require("mongoose");
const File = require("../../models/File");
const Picture = require("../../models/Picture");
const Project = require("../../models/Project");
const WIP = require("../../models/WIP");
const { processFilters } = require("../ProcessFilters");

exports.getByProjectId = async (id, props = {}, userId) => {
  const defaultFields = {
    originalName: 1,
    uploadedAt: 1,
    uploadedBy: 1,
    type: 1,
    attachmentType: 1,
    wipNumber: 1,
  };
  const defaultFileFilter = ["fileDelivertReq"];

  const { fields, page, limit = 12, filter = [] } = props;
  if (filter.length > 0) {
    filter.forEach((item) => {
      const { field, operator } = item;
      if (field === "team" || field === "type") {
        item.field = "type";
        if (operator === "is") item.operator = "contains";
        if (operator === "not") item.operator = "notContains";
        if (operator === "isAnyOf") item.operator = "containsAnyOf";
      }
    });
  }
  const queryObject = processFilters(filter);

  try {
    if (userId) {
      const project = await Project.findById(id, { saleOwner: 1 });
      if (userId && project.saleOwner.toString() !== userId)
        throw new Error("Forbidden: User does not have access to that project");
    } else defaultFileFilter.push("fileQuotation");

    const pipeline = [
      { $addFields: { attachmentType: "file" } },
      {
        $unionWith: {
          coll: "pictures",
          pipeline: [{ $addFields: { attachmentType: "picture" } }],
        },
      },
      { $match: { isDeleted: 0, projectId: new mongoose.Types.ObjectId(id), type: { $nin: defaultFileFilter } } },
      {
        $lookup: {
          from: "wips",
          localField: "wipId",
          foreignField: "_id",
          as: "wip",
        },
      },
      {
        $addFields: {
          wipNumber: { $arrayElemAt: ["$wip.wipNumber", 0] },
        },
      },
      { $project: defaultFields || fields },
      { $match: queryObject },
    ];

    const fileQuery = [
      { $match: queryObject },
      { $project: fields || defaultFields },
      {
        $lookup: {
          from: "wips",
          localField: "wipId",
          foreignField: "_id",
          as: "wip",
        },
      },
      {
        $addFields: {
          wipNumber: { $arrayElemAt: ["$wip.wipNumber", 0] },
          attachmentType: "file",
        },
      },
      { $project: { wip: 0 } },
    ];

    const countPipeline = [...pipeline, { $count: "totalCount" }];
    pipeline.push({ $sort: { uploadedAt: -1 } });
    if (page) {
      const skip = (page - 1) * limit;
      pipeline.push({ $skip: skip }, { $limit: limit });
    }

    const files = await File.aggregate(pipeline);

    const totalCountResult = await File.aggregate(countPipeline);
    const total = totalCountResult.length > 0 ? totalCountResult[0].totalCount : 0;

    return {
      files,
      total,
    };
  } catch (error) {
    throw error;
  }
};

exports.getFileByWIPId = async (id, props = {}) => {
  const defaultFields = {
    originalName: 1,
    wipId: 1,
    uploadedAt: 1,
    uploadedBy: 1,
    type: 1,
    attachmentType: 1,
  };

  const { fields, page, limit = 12, filter = [] } = props;
  if (filter.length > 0) {
    filter.forEach((item) => {
      const { field, operator } = item;
      if (field === "team" || field === "type") {
        item.field = "type";
        if (operator === "is") item.operator = "contains";
        if (operator === "not") item.operator = "notContains";
        if (operator === "isAnyOf") item.operator = "containsAnyOf";
      }
    });
  }

  let queryObject = {
    ...processFilters(filter),
    wipId: new mongoose.Types.ObjectId(id),
    isDeleted: 0,
  };

  try {
    const pictureQuery = [
      { $match: queryObject },
      { $project: fields || defaultFields },
      { $addFields: { attachmentType: "picture" } },
    ];

    const fileQuery = [
      { $match: queryObject },
      { $project: fields || defaultFields },
      { $addFields: { attachmentType: "file" } },
    ];

    let combinedQuery = [...pictureQuery, { $unionWith: { coll: "files", pipeline: fileQuery } }];

    if (page) {
      const skip = (page - 1) * limit;
      combinedQuery.push({ $skip: skip }, { $limit: limit });
    }

    const files = await Picture.aggregate(combinedQuery);

    const total = await Picture.aggregate([
      { $match: queryObject },
      { $unionWith: { coll: "files", pipeline: [{ $match: queryObject }] } },
      { $count: "total" },
    ]);

    return {
      total: total.length > 0 ? total[0].total : 0,
      files,
    };
  } catch (error) {
    throw error;
  }
};

exports.getById = async (id, type, props = {}, username) => {
  //use for check access
  const commonFields = { uploadedBy: 1, type: 1 };

  const { fields, filter = [] } = props;
  const model = type === "file" || "shipment" ? File : Picture;

  try {
    const attachment = await model.findById(id, { ...fields, ...commonFields });
    if (!attachment) {
      throw new Error("Not Found: File Not Found");
    }
    if (attachment.type === "fileQuotation" && attachment.uploadedBy !== username)
      throw new Error("Forbidden: User does not have access to that file");

    return attachment;
  } catch (error) {
    throw error;
  }
};
