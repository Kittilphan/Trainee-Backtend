const Vendor = require("../../models/Vendor");
const debug = require("debug")("dcsapp:controller:Vendor");
const { payloadVerify } = require("../DataHelper");
const { processFilters } = require("../ProcessFilters");

exports.list = async (props = {}) => {
  const defaultFields = {
    _id: 1,
    name: 1,
    countVendors: 1,
    createdAt: 1,
    updatedAt: 1,
    createdBy: 1,
    updatedBy: 1,
  };
  const { fields, page, limit = 12, filter = [], query } = props;
  const skip = page ? (page - 1) * limit : 0;
  let queryObject = processFilters(filter);

  if (query) {
    queryObject = {
      ...queryObject,
      $or: [{ name: { $regex: query, $options: "i" } }],
    };
  }

  const vendorQuery = Vendor.find(queryObject, fields || defaultFields).sort({ name: 1 });

  if (page) {
    vendorQuery.skip(skip).limit(limit);
  }

  try {
    const totalVendors = await Vendor.countDocuments();
    const vendors = await vendorQuery;

    return {
      total: totalVendors,
      vendors,
    };
  } catch (error) {
    throw error;
  }
};

exports.getById = async (id, props = {}) => {
  if (!id) throw new Error(`invalid given id`);
  const defaultFields = {};
  const { fields } = props;
  try {
    const vendor = await Vendor.findById(id, fields || defaultFields);
    return vendor;
  } catch (error) {
    throw error;
  }
};

exports.add = async (payload) => {
  debug(`Vendor.add() payload=%o`, payload);
  payloadVerify(payload);

  const { name, actionBy } = payload;

  const props = {
    name: name,
    createdBy: actionBy,
    updatedBy: actionBy,
  };
  const vendor = new Vendor(props);
  try {
    const saved = await vendor.save();
    return saved;
  } catch (error) {
    debug(`ERROR Vendor.add()`, error.message);
    throw error;
  }
};

exports.updateById = async (id, payload) => {
  debug(`Vendor.updateById() id=%s payload=%o`, id, payload);
  payloadVerify(payload);

  const { name, actionBy } = payload;

  const props = {
    name: name,
    updatedBy: actionBy,
  };

  try {
    const updatedVendor = await Vendor.findByIdAndUpdate(id, props);
    if (!updatedVendor) {
      throw new Error(`Vendor with id ${id} not found`);
    }
    return updatedVendor;
  } catch (error) {
    debug(`ERROR Vendor.updateById()`, error.message);
    throw error;
  }
};
