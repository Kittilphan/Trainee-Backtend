const mongoose = require("mongoose");
const Project = require("../../models/Project");
const { processFilters } = require("../ProcessFilters");

exports.list = async (props = {}, userId) => {
  console.log("userId", userId);

  const defaultFields = {
    projectName: 1,
    projectStartAt: 1,
    projectEndAt: 1,
    customerName: { $ifNull: ["$customer.alias", "$customer.name"] },
    xoDetails: {
      $map: {
        input: "$xoDetails",
        as: "xo",
        in: {
          xoNumber: "$$xo.xoNumber",
          vendorName: "$$xo.vendor",
        },
      },
    },
  };

  const { fields = defaultFields, page, limit = 12, filter = [], query } = props;

  let queryObject = processFilters(filter);
  const { customer, ...projectQuery } = queryObject;

  try {
    if (userId) projectQuery.saleOwner = new mongoose.Types.ObjectId(userId);

    let customerQuery = {};
    if (customer) {
      customerQuery = { $or: [{ "customer.name": customer }, { "customer.alias": customer }] };
    }

    let searchQuery = {};
    if (query) {
      searchQuery = {
        $or: [
          { projectName: { $regex: query, $options: "i" } },
          { "customer.name": { $regex: query, $options: "i" } },
          { "customer.alias": { $regex: query, $options: "i" } },
        ],
      };
    }

    const pipeline = [
      {
        $match: projectQuery,
      },
      {
        $lookup: {
          from: "xos",
          localField: "_id",
          foreignField: "projectId",
          as: "xoDetails",
        },
      },
      {
        $lookup: {
          from: "customers",
          localField: "customerId",
          foreignField: "_id",
          as: "customer",
        },
      },
      {
        $addFields: {
          customer: { $ifNull: [{ $arrayElemAt: ["$customer", 0] }, null] },
        },
      },
      { $match: customerQuery },
      { $match: { ...searchQuery } },
      {
        $project: fields || defaultFields,
      },
    ];

    if (page) {
      const skip = (page - 1) * limit;
      pipeline.push({ $skip: skip }, { $limit: limit });
    }

    const projects = await Project.aggregate(pipeline);

    return projects;
  } catch (error) {
    throw error;
  }
};
