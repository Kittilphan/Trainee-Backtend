const { default: mongoose } = require("mongoose");
const Customer = require("../../models/Customer");
const CustomerTemp = require("../../models/CustomerTemp");
const debug = require("debug")("dcsapp:controller:customer");
const { payloadVerify } = require("../DataHelper");
const { processFilters } = require("../ProcessFilters");
const { filterNullValues } = require("../FilterNullValues");

exports.list = async (props = {}, username) => {
  const defaultFields = {
    _id: 1,
    accNumber: 1,
    isTemp: 1,
    name: 1,
    alias: 1,
    countProjects: 1,
    createdAt: 1,
    updatedAt: 1,
    createdBy: 1,
    updatedBy: 1,
  };

  const { fields, page, limit = 12, filter = [], query, areAll = false } = props;
  const { countProjects, ...queryObject } = processFilters(filter);
  try {
    if (!areAll) {
      queryObject.createdBy = username;
    }
    let countProject = {};
    if (countProjects && countProjects !== null) countProject = { countProjects: countProjects };
    let searchQuery = {};
    if (query) {
      searchQuery = {
        $or: [
          { accNumber: { $regex: query, $options: "i" } },
          { name: { $regex: query, $options: "i" } },
          {
            locations: {
              $elemMatch: {
                $or: [{ location: { $regex: query, $options: "i" } }, { label: { $regex: query, $options: "i" } }],
              },
            },
          },
        ],
      };
    }
    const pipeline = [
      // {
      //   $unionWith: { coll: "customertemps" },
      // },
      { $match: queryObject },
      {
        $lookup: {
          from: "projects",
          localField: "_id",
          foreignField: "customerId",
          as: "projects",
        },
      },
      {
        $addFields: {
          countProjects: { $ifNull: [{ $size: "$projects" }, 0] },
        },
      },
      { $match: { ...countProject, ...searchQuery } },
      { $project: fields || defaultFields },
    ];

    const countPipeline = [...pipeline, { $count: "totalCount" }];
    if (page) {
      pipeline.push({ $sort: { name: 1 } });
      const skip = (page - 1) * limit;
      pipeline.push({ $skip: skip }, { $limit: limit });
    }

    const customers = await Customer.aggregate(pipeline);

    const totalCountResult = await Customer.aggregate(countPipeline);
    const total = totalCountResult.length > 0 ? totalCountResult[0].totalCount : 0;

    return {
      total,
      customers,
    };
  } catch (error) {
    throw error;
  }
};

exports.getById = async (id, props = {}, username) => {
  if (!id) throw new Error(`invalid given id`);
  const defaultFields = {};
  const { fields, isTemp } = props;
  try {
    const model = isTemp ? CustomerTemp : Customer;
    const customerId = new mongoose.Types.ObjectId(id);
    const customer = await model.findOne({ _id: customerId, createdBy: username }, fields || defaultFields);
    return customer;
  } catch (error) {
    throw error;
  }
};

exports.getLocationsById = async (id, props = {}) => {
  if (!id) throw new Error(`invalid given id`);
  const defaultFields = {};
  const { fields, isTemp } = props;
  try {
    const model = isTemp ? CustomerTemp : Customer;
    const customerId = new mongoose.Types.ObjectId(id);
    const { locations } = await model.findOne({ _id: customerId }, fields || defaultFields);
    return locations;
  } catch (error) {
    throw error;
  }
};

exports.add = async (payload) => {
  payloadVerify(payload);
  const { name, actionBy } = payload;
  debug(`customer.add() payload=%o`, payload);
  const props = { name, createdBy: actionBy, updatedBy: actionBy };
  const customer = new CustomerTemp(props);
  try {
    const saved = await customer.save();
    return saved;
  } catch (error) {
    debug(`ERROR customer.add()`, error.message);
    throw error;
  }
};

exports.updateById = async (id, payload) => {
  if (!id) throw new Error(`invalid given id`);
  payloadVerify(payload);
  const { name, actionBy, isTemp, alias, contact, locations } = payload;
  debug(`customer.add() payload=%o`, payload);
  const props = filterNullValues({ name, alias, contact, locations, updatedBy: actionBy });
  try {
    let updatedDocument;
    if (isTemp === 1) {
      // Update CustomerTemp collection
      updatedDocument = await CustomerTemp.findByIdAndUpdate(id, props);
    } else if (isTemp === 0) {
      // Update Customer collection
      updatedDocument = await Customer.findByIdAndUpdate(id, props);
    } else {
      throw new Error(`Invalid value for isTemp: ${isTemp}`);
    }

    if (!updatedDocument) {
      throw new Error(`Document with ID ${id} not found`);
    }

    return updatedDocument;
  } catch (error) {
    debug(`ERROR customer.updateById()`, error.message);
    throw error;
  }
};
