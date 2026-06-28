const mongoose = require("mongoose");
const Project = require("../../models/Project");
const File = require("../../models/File");
const Picture = require("../../models/Picture");
const User = require("../../models/User");
const XO = require("../../models/XO");
const ActivityLog = require("../../models/ActivityLog");
const Delivery = require("../../models/DeliveryRequest");
const Customer = require("../../models/Customer");
const CustomerTemp = require("../../models/CustomerTemp");
const { processFilters } = require("../ProcessFilters");
const activityTemplates = require("../../utils/logActivity/logActivityTemplates");

exports.list = async (props = {}, userId) => {
  const defaultFields = {
    projectName: 1,
    countWIPs: 1,
    description: 1,
    customerIsTemp: 1,
    state: 1,
    createdAt: 1,
    createdBy: 1,
    lastUpdatedAt: 1,
    lastUpdatedBy: 1,
    "customer.name": 1,
    "customer.alias": 1,
  };
  const { fields, page, limit = 12, filter = [], query } = props;

  let queryObject = processFilters(filter);
  const { customer, countWIPs, ...projectQuery } = queryObject;

  try {
    // send user id when user.roles includes "sale"
    if (userId) projectQuery.saleOwner = new mongoose.Types.ObjectId(userId);

    let customerQuery = {};
    if (customer) {
      customerQuery = { $or: [{ "customer.name": customer }, { "customer.alias": customer }] };
    }

    let countWIP = {};
    if (countWIPs && countWIPs !== undefined) {
      countWIP = { countWIPs: countWIPs };
    }

    let searchQuery = {};
    if (query) {
      searchQuery = {
        $or: [
          { projectName: { $regex: query, $options: "i" } },
          { "customer.name": { $regex: query, $options: "i" } },
          { "customer.alias": { $regex: query, $options: "i" } },
          { description: { $regex: query, $options: "i" } },
          { outOfWork: { $regex: query, $options: "i" } },
          { scopeOfWork: { $regex: query, $options: "i" } },
          { remark: { $regex: query, $options: "i" } },
          { createdBy: { $regex: query, $options: "i" } },
        ],
      };
    }

    let projectLookup = [];
    if (fields?.presales)
      projectLookup.push({
        $lookup: {
          from: "users",
          localField: "presales",
          foreignField: "_id",
          as: "presales",
        },
      });
    if (fields?.cabling)
      projectLookup.push({
        $lookup: {
          from: "users",
          localField: "cabling",
          foreignField: "_id",
          as: "cabling",
        },
      });
    if (fields?.dataCenter)
      projectLookup.push({
        $lookup: {
          from: "users",
          localField: "dataCenter",
          foreignField: "_id",
          as: "dataCenter",
        },
      });

    let pipeline = [
      { $match: projectQuery },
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
      {
        $lookup: {
          from: "wips",
          localField: "_id",
          foreignField: "projectId",
          as: "countWIPs",
        },
      },
      ...projectLookup,
      {
        $addFields: {
          countWIPs: { $ifNull: [{ $size: "$countWIPs" }, 0] },
        },
      },
      { $match: { ...countWIP, ...searchQuery } },
      {
        $project: fields || defaultFields,
      },
    ];

    const countPipeline = [...pipeline, { $count: "totalCount" }];
    pipeline.push({ $sort: { createdAt: -1 } });

    if (page) {
      const skip = (page - 1) * limit;
      pipeline.push({ $skip: skip }, { $limit: limit });
    }

    const projects = await Project.aggregate(pipeline);

    const totalCountResult = await Project.aggregate(countPipeline);
    const total = totalCountResult.length > 0 ? totalCountResult[0].totalCount : 0;

    return {
      projects,
      total,
    };
  } catch (error) {
    throw error;
  }
};

exports.getById = async (id, props = {}, userId) => {
  if (!id) throw new Error(`invalid given id`);
  const defaultFields = userId ? {} : { fileQuotation: 0 };
  const { fields } = props;

  try {
    const project = await Project.findById(id, fields || defaultFields);
    if (!project) throw new Error("Not Found: Project Not Found");

    // send user id when user.roles includes "sale"
    if (userId && project.saleOwner.toString() !== userId)
      throw new Error("Forbidden: User does not have access to that project");

    await project.populate([
      { path: "customer", select: "name alias isTemp" },
      {
        path: "pmProject presaleLeaders cablingLeader dataCenterLeader presales cabling dataCenter smg",
        select: "displayName username nickname",
      },
    ]);
    const fileFields = { originalName: 1, uploadedBy: 1, attachmentType: 1, remark: 1 };

    const fetchFiles = async (type) => {
      const fileIds = [];
      const pictureIds = [];
      (project[type] || []).forEach((file) => {
        if (file.type === "file") {
          fileIds.push(file.reference);
        } else if (file.type === "picture") {
          pictureIds.push(file.reference);
        }
      });

      const fileQuery = fileIds.length > 0 ? File.find({ _id: { $in: fileIds } }, fileFields).lean() : [];
      const pictureQuery = pictureIds.length > 0 ? Picture.find({ _id: { $in: pictureIds } }, fileFields).lean() : [];

      const [files, pictures] = await Promise.all([fileQuery, pictureQuery]);

      const filesWithAttachmentType = files.map((file) => ({ ...file, attachmentType: "file" }));
      const picturesWithAttachmentType = pictures.map((picture) => ({ ...picture, attachmentType: "picture" }));

      return [...filesWithAttachmentType, ...picturesWithAttachmentType];
    };

    const filePO = await fetchFiles("filePO");

    const filePOWithXOs = await Promise.all(
      (filePO || []).map(async (po, index) => {
        const xoNumbers = await XO.find(
          { "filePO.reference": project.filePO[index].reference, projectId: project._id, isDeleted: 0 },
          { vendor: 1, xoNumber: 1, isDelete: 1 }
        );
        return {
          ...po,
          xoNumbers,
        };
      })
    );
    const projectObject = project.toObject();
    projectObject.filePO = filePOWithXOs;

    return projectObject;
  } catch (error) {
    throw error;
  }
};

exports.getActivity = async (id, userRole, userId) => {
  const { projectName, createdBy, saleOwner, customerIsTemp } = await Project.findById(id, {
    projectName: 1,
    createdBy: 1,
    saleOwner: 1,
    customerIsTemp: 1,
  });

  if (userRole.includes("sale") && !saleOwner.equals(userId)) {
    throw new Error("Forbidden: User does not have access to this Project");
  }

  const ProjectActivity = await ActivityLog.find(
    {
      $or: [
        { endpoint: { $regex: new RegExp(`^/api/projects/[^/]+/${id}$`) } },
        { endpoint: "/api/projects/initial", "metaData.projectName": projectName, username: createdBy },
      ],
    },
    { username: 1, metaData: 1, timestamp: 1, info: 1 }
  );

  const ProjectDelivery = await Delivery.find({ projectId: `${id}` }, { createdBy: 1, createdAt: 1 });

  const assignKeys = [
    "pmProject",
    "presaleLeaders",
    "presales",
    "cablingLeader",
    "cabling",
    "dataCenterLeader",
    "dataCenter",
  ];

  const uploadKeys = [
    "presaleFileDiagram",
    "presaleSurveyPicture",
    "presaleFileBom",
    "presaleFileConfig",
    "presaleFileTor",
    "presaleFileComply",
    "presaleFilePresentation",
    "presaleFileProposal",
    "presaleFilePoc",
    "presaleFileFloorPlan",
    "cablingFileDiagram",
    "cablingSurveyPicture",
    "cablingFileBom",
    "cablingFileConfig",
    "cablingFileTor",
    "cablingFileComply",
    "cablingFilePresentation",
    "cablingFileProposal",
    "cablingFilePoc",
    "cablingFileFloorPlan",
    "dataCenterFileDiagram",
    "dataCenterSurveyPicture",
    "dataCenterFileBom",
    "dataCenterFileConfig",
    "dataCenterFileTor",
    "dataCenterFileComply",
    "dataCenterFilePresentation",
    "dataCenterFileProposal",
    "dataCenterFilePoc",
    "dataCenterFileFloorPlan",
    "fileDeleted",
  ];

  const extractUsernames = async (data) => {
    const returnData = {};

    if (Object.keys(data).length > 0) {
      await Promise.all(
        Object.keys(data).map(async (key) => {
          if (assignKeys.includes(key)) {
            if (Array.isArray(data[key])) {
              returnData[activityTemplates[key] || key] = await Promise.all(
                data[key].map(async (value) => {
                  if (value === "undefined" || value === "" || value === undefined || value === null) {
                    return "Unassign";
                  }
                  const user = await User.findById(value, { username: 1, nickname: 1 });
                  return user?.displayName;
                })
              );
            } else {
              if (data[key] === "undefined" || data[key] === "" || data[key] === undefined || data[key] === null) {
                returnData[activityTemplates[key] || key] = "Unassign";
              } else {
                const user = await User.findById(data[key], { username: 1, nickname: 1 });
                returnData[activityTemplates[key] || key] = user?.displayName;
              }
            }
          } else if (key === "fileDeleted") {
            let originalNames = [];
            const ids = Array.isArray(data[key]) ? data[key] : [data[key]];
            for (const id of ids) {
              if (id !== "undefined" && id !== "" && id !== undefined && id !== null) {
                const file = await File.findById(id, { originalName: 1 });
                if (file && file.originalName) {
                  originalNames.push(file.originalName);
                } else {
                  const picture = await Picture.findById(id, { originalName: 1 });
                  if (picture && picture.originalName) {
                    originalNames.push(picture.originalName);
                  }
                }
              }
            }
            returnData[activityTemplates[key] || key] = originalNames.length > 1 ? originalNames : originalNames[0];
          } else if (key === "customer") {
            const { _id } = JSON.parse(data[key]);
            const customerModel = customerIsTemp === 0 ? Customer : CustomerTemp;
            const customer = await customerModel.findById(_id, { name: 1 });
            if (customer && customer.name) {
              returnData[activityTemplates[key] || key] = customer.name;
            }
          } else if (key === "xoNumbers") {
            const xoAll = data[key].map((xos) => JSON.parse(xos));
            let arrayTemp = [];
            for (const xos of xoAll) {
              if (xos !== null) {
                for (const xo of xos) {
                  if (xo?.isDeleted !== 1) {
                    arrayTemp.push(xo?.xoNumber);
                  }
                }
              }
            }
            returnData[activityTemplates[key] || key] = arrayTemp;
          } else {
            returnData[activityTemplates[key] || key] = data[key];
          }
        })
      );

      return returnData;
    }
    return undefined;
  };

  const formattedProjectActivity = await Promise.all(
    ProjectActivity.map(async (project) => {
      const hasAssignments = project.metaData && assignKeys.some((key) => project.metaData[key]);
      const hasFileUploads = project.metaData && uploadKeys.some((key) => project.metaData[key]);

      return {
        header:
          project.info === "POST"
            ? "Create Project"
            : hasAssignments
            ? "Assign Presale/Leader"
            : hasFileUploads
            ? "Upload file in project"
            : "Update Project data",
        actionBy: project.username,
        actionAt: project.timestamp,
        metadata: project.metaData ? await extractUsernames(project.metaData) : "",
      };
    })
  );

  const formattedProjectDelivery = ProjectDelivery.map((delivery) => ({
    header: "Send delivery request in project",
    actionBy: delivery.createdBy,
    actionAt: delivery.createdAt,
  }));

  const response = [...formattedProjectActivity, ...formattedProjectDelivery];
  response.sort((first, second) => new Date(second.actionAt) - new Date(first.actionAt));

  try {
    return response;
  } catch (err) {
    throw err;
  }
};
