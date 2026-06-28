const Project = require("../../models/Project");
const WIPModel = require("../../models/WIP");
const User = require("../../models/User");
const Customer = require("../../models/Customer");
const CustomerTemp = require("../../models/CustomerTemp");
const DeliveryRequest = require("../../models/DeliveryRequest");
const debug = require("debug")("dcsapp:controller:DeliveryRequest");
const { payloadVerify } = require("../DataHelper");
const { processFilters } = require("../ProcessFilters");
const { classifyAndSaveFiles } = require("../handleFiles");
const { sendMail } = require("../sendMail");
const mongoose = require("mongoose");

exports.list = async (props = {}, username) => {
  const defaultFields = {
    _id: 1,
    status: 1,
    deliveryAt: 1,
    wipNumber: 1,
    xoNumbers: 1,
    saleOwner: 1,
    updatedBy: 1,
    updatedAt: 1,
    createdBy: 1,
    createdAt: 1,
  };
  const { fields, page, limit = 12, filter, query } = props;

  const skip = page ? (page - 1) * limit : 0;

  let { customer, project, ...queryObject } = processFilters(filter) || {};

  try {
    // send user id when user.roles includes "sale"
    if (username) queryObject.saleOwner = username;

    let searchQuery = {};
    if (query) {
      searchQuery = {
        $or: [
          { "customer.name": { $regex: query, $options: "i" } },
          { "customer.alias": { $regex: query, $options: "i" } },
          { "project.projectName": { $regex: query, $options: "i" } },
          { wipNumber: { $regex: query, $options: "i" } },
          { site: { $regex: query, $options: "i" } },
          { address: { $regex: query, $options: "i" } },
          { contactPerson: { $regex: query, $options: "i" } },
          { remark: { $regex: query, $options: "i" } },
          { xoNumbers: { $regex: query, $options: "i" } },
          { saleOwner: { $regex: query, $options: "i" } },
          { createdBy: { $regex: query, $options: "i" } },
        ],
      };
    }

    let customerQuery = {};
    if (customer) {
      customerQuery = { $or: [{ "customer.name": customer }, { "customer.alias": customer }] };
    }

    let projectQuery = {};
    if (project) {
      projectQuery = { "project.projectName": project };
    }

    let pipeline = [
      { $match: queryObject },
      // { $match: { customerIsTemp: 0 } },
      {
        $lookup: {
          from: "customers",
          localField: "customerId",
          foreignField: "_id",
          as: "customer",
        },
      },
      { $match: customerQuery },
      { $unwind: "$customer" },
      // {
      //   $unionWith: {
      //     coll: "deliveryrequests",
      //     pipeline: [
      //       { $match: { customerIsTemp: 1 } },
      //       {
      //         $lookup: {
      //           from: "customertemps",
      //           localField: "customerId",
      //           foreignField: "_id",
      //           as: "customer",
      //         },
      //       },
      //       { $match: customerQuery },
      //       { $unwind: "$customer" },
      //     ],
      //   },
      // },
      {
        $lookup: {
          from: "projects",
          localField: "projectId",
          foreignField: "_id",
          as: "project",
        },
      },
      { $unwind: "$project" },
      {
        $match: { ...projectQuery, ...searchQuery },
      },
      {
        $project: {
          ...(defaultFields || fields),
          "project.projectName": 1,
          "customer.name": 1,
          "customer.alias": 1,
        },
      },
    ];
    const countPipeline = [...pipeline, { $count: "totalCount" }];
    pipeline.push({ $sort: { createdAt: -1 } });

    if (page) {
      pipeline.push({ $skip: skip }, { $limit: limit });
    }

    const requests = await DeliveryRequest.aggregate(pipeline);

    const totalCountResult = await DeliveryRequest.aggregate(countPipeline);
    const total = totalCountResult.length > 0 ? totalCountResult[0].totalCount : 0;

    return {
      total,
      requests,
    };
  } catch (error) {
    throw error;
  }
};

exports.getById = async (id, props = {}, username) => {
  if (!id) throw new Error(`invalid given id`);
  const defaultFields = {};
  const { fields } = props;
  try {
    const deliveryRequest = await DeliveryRequest.findById(id, fields || defaultFields).populate([
      { path: "customer", select: "name alias" },
      { path: "presale", select: "username nickname displayName" },
      { path: "designated", select: "username nickname displayName" },
      { path: "project", select: "projectName" },
    ]);

    return deliveryRequest;
  } catch (error) {
    throw error;
  }
};

exports.add = async (payload, username, userId, userRole) => {
  debug(`DeliveryRequest.add() payload=%o`, payload);
  payloadVerify(payload);

  userId = new mongoose.Types.ObjectId(userId);

  const {
    projectId,
    deliveryAt,
    implementation,
    expectCompletaionAt,
    jobRequestDetail,
    customerId,
    customerIsTemp,
    presale,
    site,
    address,
    contactPerson,
    remark,
    actionBy,
    wipId,
    xoNumber,
    fileDelivertReq,
    designated,
    ccto,
  } = payload;

  if (!xoNumber) {
    throw new Error("xo Number is Required");
  }

  // Find project owner
  const project = await Project.findById(projectId, {
    _id: 1,
    projectName: 1,
    saleOwner: 1,
    presaleLeaders: 1,
    presales: 1,
    pmProject: 1,
    customerId: 1,
    customerIsTemp: 1,
    cablingLeader: 1,
    cabling: 1,
    dataCenterLeader: 1,
    dataCenter: 1,
    createdBy: 1,
  });
  if (username && username !== project.createdBy)
    throw new Error("Forbidden: You are not authorized to make this Delivery Request.");

  const wip = await WIPModel.findById(wipId);

  if (!userRole.includes("sale")) {
    if (!new mongoose.Types.ObjectId(projectId).equals(wip?.projectId)) {
      throw new Error("Not Found: WIP not found");
    }

    const isEngineerLeader = userRole.indexOf("engineer-leader") !== -1;
    const isCablingLeader = userRole.indexOf("cabling-leader") !== -1;
    const isDataCenterLeader = userRole.indexOf("data-center-leader") !== -1;
    const isEngineer = userRole.indexOf("engineer") !== -1;
    const isCabling = userRole.indexOf("cabling") !== -1;
    const isDataCenter = userRole.indexOf("data-center") !== -1;

    if (isEngineerLeader && wip.typeEngineer.length !== 0) {
    } else if (isCablingLeader && wip.typeCabling.length !== 0) {
    } else if (isDataCenterLeader && wip.typeDataCenter.length !== 0) {
    } else if (
      isEngineer &&
      (wip.engineerOwner?.equals(userId) ||
        wip.engineerConsult?.includes(userId) ||
        wip.engineerAdditional?.includes(userId))
    ) {
    } else if (
      isCabling &&
      (wip.cablingOwner?.equals(userId) ||
        wip.cablingConsult?.includes(userId) ||
        wip.cablingAdditional?.includes(userId))
    ) {
    } else if (
      isDataCenter &&
      (wip.datacenterOwner?.equals(userId) ||
        wip.datacenterConsult?.includes(userId) ||
        wip.datacenterAdditional?.includes(userId))
    ) {
    } else {
      throw new Error("Forbidden: You are not authorized to make this Delivery Request.");
    }
  }

  const props = {
    projectId,
    deliveryAt,
    implementation,
    expectCompletaionAt,
    jobRequestDetail,
    customerId: project.customerId || customerId,
    customerIsTemp: project.customerIsTemp || customerIsTemp,
    site,
    address,
    presale,
    contactPerson,
    designated,
    ccto,
    remark,
    wipNumber: wip?.wipNumber,
    saleOwner: project.createdBy,
    createdBy: actionBy,
    updatedBy: actionBy,
  };

  const request = new DeliveryRequest(props);

  const savedFiles = await classifyAndSaveFiles(fileDelivertReq, projectId, wipId, actionBy);

  const deliveryFiles = [];
  for (const xoItem of xoNumber) {
    const { xoNumber, fileReqIndex, areAll } = JSON.parse(xoItem);

    request.xoNumbers.push(xoNumber);
    request.allItemXo.push(areAll || null);

    const associatedFiles = fileReqIndex.map((index) => savedFiles[index]);

    associatedFiles.forEach((file) => {
      deliveryFiles.push({
        reference: file.reference,
        type: file.type,
        xo: xoNumber,
        description: file.description,
      });
    });
  }

  request.fileDelivertReq = deliveryFiles;

  try {
    const saved = await request.save();
    //if save and req by sale
    if (saved && username === project.createdBy) {
      sendMail({
        event: "Request Delivery by Sales",
        to: ["6"],
        cc: ["1", "8"],
        project: project,
        delivery: request,
      });
    }

    if (wip?.wipNumber && wip?.wipNumber !== undefined && wip?.wipNumber !== null) {
      sendMail({
        event: "Request Delivery by Engineer",
        to: ["6"],
        cc: ["1", "5", "8"],
        project: project,
        wip: wip,
        delivery: request,
      });
    }

    return saved;
  } catch (error) {
    debug(`ERROR DeliveryRequest.add()`, error.message);
    throw error;
  }
};
exports.updateById = async (id, payload, isAdmin, actionBy) => {
  debug(`DeliveryRequest.updateById() payload=%o`, payload);
  payloadVerify(payload);

  const { status, remark } = payload;

  let UpdateProps = {};
  if (isAdmin) UpdateProps = { status, remark };
  else {
    //is sale
    if (status !== 2) {
      throw new Error("Forbidden: You do not have permission to change status to the selected option");
    }
    UpdateProps = { status, remark };
  }

  try {
    const request = await DeliveryRequest.findByIdAndUpdate(id, { ...payload, updatedBy: actionBy });
    if (!request) {
      throw new Error("Not Found: Delivery Request not found");
    }
    return request;
  } catch (err) {
    throw new Error(err);
  }
};
