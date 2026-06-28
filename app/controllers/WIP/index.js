const WIPModel = require("../../models/WIP");
const Project = require("../../models/Project");
const File = require("../../models/File");
const Picture = require("../../models/Picture");
const XO = require("../../models/XO");
const User = require("../../models/User");
const ActivityLog = require("../../models/ActivityLog");
const Delivery = require("../../models/DeliveryRequest");
const debug = require("debug")("dcsapp:controller:WIP");
const { payloadVerify } = require("../DataHelper");
const { handleFileChange } = require("../handleFiles");
const { filterNullValues } = require("../FilterNullValues");
const mongoose = require("mongoose");
const { sendMail } = require("../sendMail");
const activityTemplates = require("../../utils/logActivity/logActivityTemplates");

const getByProjectId = async (projectId, userId, userRoles) => {
  userId = new mongoose.Types.ObjectId(userId);

  try {
    const matchCondition = {
      projectId: new mongoose.Types.ObjectId(projectId),
    };

    if (userRoles.includes("sale")) {
      matchCondition.saleOwner = userId;
    }
    const pipeline = [
      {
        $match: matchCondition,
      },
      {
        $lookup: {
          from: "users",
          localField: "engineerOwner",
          foreignField: "_id",
          as: "engineerOwner",
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "cablingOwner",
          foreignField: "_id",
          as: "cablingOwner",
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "datacenterOwner",
          foreignField: "_id",
          as: "datacenterOwner",
        },
      },
      {
        $project: {
          wipNumber: 1,
          expectedCompleteDate: 1,
          status: 1,
          engineerOwner: {
            $arrayElemAt: [
              {
                $map: {
                  input: "$engineerOwner",
                  as: "owner",
                  in: {
                    displayName: {
                      $concat: ["$$owner.username", " (", "$$owner.nickname", ")"],
                    },
                  },
                },
              },
              0,
            ],
          },
          cablingOwner: {
            $arrayElemAt: [
              {
                $map: {
                  input: "$cablingOwner",
                  as: "owner",
                  in: {
                    displayName: {
                      $concat: ["$$owner.username", " (", "$$owner.nickname", ")"],
                    },
                  },
                },
              },
              0,
            ],
          },
          datacenterOwner: {
            $arrayElemAt: [
              {
                $map: {
                  input: "$datacenterOwner",
                  as: "owner",
                  in: {
                    displayName: {
                      $concat: ["$$owner.username", " (", "$$owner.nickname", ")"],
                    },
                  },
                },
              },
              0,
            ],
          },
        },
      },
    ];

    const wips = await WIPModel.aggregate(pipeline);

    return wips.length > 0 ? wips : null;
  } catch (err) {
    throw err;
  }
};

const getById = async (id, userId, userRoles, props = {}) => {
  userId = new mongoose.Types.ObjectId(userId);
  const defaultFields = {
    _id: 1,
    projectCode: 1,
    projectName: 1,
    customerId: 1,
    customerIsTemp: 1,
    state: 1,
    presaleLeaders: 1,
    presales: 1,
    cablingLeader: 1,
    cabling: 1,
    dataCenterLeader: 1,
    dataCenter: 1,
    pmProject: 1,
    pmProjectStatus: 1,
    saleOwner: 1,
    filePO: 1,
    description: 1,
    outOfWork: 1,
    remark: 1,
    scopeOfWork: 1,
    contractEndAt: 1,
    contractStartAt: 1,
    projectEndAt: 1,
    projectStartAt: 1,
    updatedBySaleAt: 1,
    updatedBySaleName: 1,
    createdBy: 1,
    lastUpdatedBy: 1,
  };
  const { fields } = props;

  try {
    const response = { project: {}, wip: {} };

    const wip = await WIPModel.findById(id);
    if (!wip) {
      throw new Error("Not Found: WIP not found");
    }

    if (userRoles.includes("sale") && !wip.saleOwner.equals(userId)) {
      throw new Error("Forbidden: User does not have access to this WIP");
    } else {
      await wip.populate([
        { path: "pmWIP", select: "displayName username nickname" },
        { path: "engineerOwner", select: "displayName username nickname" },
        { path: "engineerConsult", select: "displayName username nickname" },
        { path: "engineerAdditional", select: "displayName username nickname" },
        { path: "cablingOwner", select: "displayName username nickname" },
        { path: "cablingConsult", select: "displayName username nickname" },
        { path: "cablingAdditional", select: "displayName username nickname" },
        { path: "datacenterOwner", select: "displayName username nickname" },
        { path: "datacenterConsult", select: "displayName username nickname" },
        { path: "datacenterAdditional", select: "displayName username nickname" },
      ]);

      response.wip = wip;
    }

    const project = await Project.findOne(wip.projectId, fields || defaultFields);
    if (project) {
      await project.populate([
        { path: "customer", select: "name isTemp" },
        {
          path: "pmProject presaleLeaders cablingLeader dataCenterLeader presales cabling dataCenter",
          select: "displayName username nickname",
        },
      ]);

      const fileFields = { originalName: 1, uploadedBy: 1, attachmentType: 1 };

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

        const fileQuery = fileIds.length > 0 ? File.find({ _id: { $in: fileIds } }, fileFields) : [];
        const pictureQuery = pictureIds.length > 0 ? Picture.find({ _id: { $in: pictureIds } }, fileFields) : [];

        const [files, pictures] = await Promise.all([fileQuery, pictureQuery]);

        return [...files, ...pictures];
      };

      const filePO = await fetchFiles("filePO");

      const filePOWithXOs = await Promise.all(
        (filePO || []).map(async (po, index) => {
          const xoNumbers = await XO.find(
            { "filePO.reference": project.filePO[index].reference, projectId: project._id, isDeleted: 0 },
            { vendor: 1, xoNumber: 1, stockReady: 1 }
          );
          return {
            _id: po._id,
            originalName: po.originalName,
            uploadedBy: po.uploadedBy,
            attachmentType: po.attachmentType,
            xoNumbers,
          };
        })
      );

      const projectObject = project.toObject();
      projectObject.filePO = filePOWithXOs;

      response.project = projectObject;
    }

    debug(`WIP.getById() payload=%o`, response);
    return response;
  } catch (err) {
    throw err;
  }
};

const getNewWIPNumber = async (userId) => {
  try {
    const { saleNumber } = await User.findById(userId, { saleNumber: 1 }).lean();

    const currentYear = (new Date().getFullYear() + 543).toString().slice(-2);
    let wipCount = await WIPModel.countDocuments({
      saleOwner: userId,
      createdAt: { $gte: new Date(new Date().getFullYear(), 0, 1) },
    });

    if (currentYear === "67") {
      wipCount += 500;
    }

    return `${process.env.WIP_NUMBER_FORMAT}${currentYear}${saleNumber}${String(wipCount + 1).padStart(3, "0")}`;
  } catch (err) {
    throw err;
  }
};

const getDataForNewWIP = async (id, userId, userRoles, props = {}) => {
  userId = new mongoose.Types.ObjectId(userId);
  const defaultFields = { pmProject: 1, filePO: 1, saleOwner: 1, projectName: 1, customerId: 1 };
  const { fields } = props;
  try {
    const response = { project: {}, newWIPNumber: await getNewWIPNumber(userId) };

    const project = await Project.findById(id, fields || defaultFields);

    if (!project) {
      throw new Error("Not Found: Project not found");
    }

    if (userRoles.includes("sale") && !project.saleOwner.equals(userId)) {
      throw new Error("Forbidden: User does not have access to this project");
    }

    if (project) {
      await project.populate([
        { path: "customer", select: "name isTemp" },
        {
          path: "pmProject presaleLeaders cablingLeader dataCenterLeader presales cabling dataCenter",
          select: "displayName username nickname",
        },
      ]);

      const fileFields = { uploadedBy: 1 };

      const fetchFiles = async (type) => {
        const files = await Promise.all(
          (project[type] || []).map(async (file) => {
            const Model = file.type === "file" ? File : Picture;
            const data = await Model.findById(file.reference, fileFields).lean();
            return {
              ...data,
              reference: file.reference,
              type: file.type,
              description: file.description,
            };
          })
        );
        return files;
      };

      const [filePO] = await Promise.all([fetchFiles("filePO")]);

      const filePOWithXOs = await Promise.all(
        (filePO || []).map(async (po, index) => {
          const xoNumbers = await XO.find(
            { "filePO.reference": project.filePO[index].reference, projectId: project._id, isDeleted: { $ne: 1 } },
            { vendor: 1, xoNumber: 1, stockReady: 1 }
          );

          return { ...po, xoNumbers };
        })
      );

      const projectObject = project.toObject();
      projectObject.filePO = filePOWithXOs;

      response.project = projectObject;
    }
    return response;
  } catch (err) {
    throw err;
  }
};

const create = async (payload, actionBy, userRole, userId) => {
  debug(`WIP.create() payload=%o`, payload);
  payloadVerify(payload);

  userId = new mongoose.Types.ObjectId(userId);

  const project = await Project.findById(payload.projectId, {
    _id: 1,
    projectName: 1,
    saleOwner: 1,
    presaleLeaders: 1,
    presales: 1,
    pmProject: 1,
    customerId: 1,
    cablingLeader: 1,
    cabling: 1,
    dataCenterLeader: 1,
    dataCenter: 1,
    customerIsTemp: 1,
  });

  if (userRole.includes("sale") && !project.saleOwner.equals(userId)) {
    throw new Error("Unauthorized create attempt");
  }

  const wipNum = await getNewWIPNumber(userId);

  const {
    projectId,
    status,
    wipNumber,
    wipName,
    filePO,
    poChecked,
    xoChecked,

    pmWIP,
    pmWIPType,

    typeEngineer,
    typeCabling,
    typeDataCenter,

    dateAssigned,
    expectedCompleteDate,
    dateOnProject,
    requestSub,
    subDetail,

    requireInternalKickoff,
    siteName,
    siteAddress,
    customerContactPerson,
    customerContactTel,
    dateTimeRequest,
    offeredDetails,
    remark,
  } = payload;

  const duplicateWIP = await WIPModel.findOne({ wipNumber: wipNumber }, { wipNumber: 1 });
  if (duplicateWIP) {
    throw new Error(`Forbidden: WIP Number is duplicate, You already have "${duplicateWIP.wipNumber}"`);
  }

  const uniqueUpdateWIP = {
    projectId,
    status,
    wipNumber: wipNumber || wipNum,
    wipName,
    filePO,
    poChecked,
    xoChecked,
    dateAssigned,
    expectedCompleteDate,
    dateOnProject,
    requestSub,
    subDetail,
    requireInternalKickoff,
    siteName,
    siteAddress,
    customerContactPerson,
    customerContactTel,
    dateTimeRequest,
    typeEngineer,
    typeCabling,
    typeDataCenter,
    offeredDetails,
    remark,
    pmWIP,
    pmWIPType,
    saleOwner: userId,
    createdAt: new Date(),
    createdBy: actionBy,
    lastUpdatedAt: new Date(),
    lastUpdatedBy: actionBy,
    updatedBySaleAt: new Date(),
    updatedBySaleName: actionBy,
  };

  const wip = new WIPModel(uniqueUpdateWIP);

  try {
    const saveWIP = await wip.save();

    project.set({ state: 2 });
    const projectsaved = await project.save();

    sendMail({
      event: "Create WIP",
      to: ["4"],
      cc: ["1", "2", "3"],
      project: project,
      wip: saveWIP,
    });

    return saveWIP;
  } catch (err) {
    throw err;
  }
};

const updateById = async (id, payload, actionBy, userRole, userId) => {
  debug(`WIP.updateById() payload=%o`, payload);
  payloadVerify(payload);

  userId = new mongoose.Types.ObjectId(userId);

  const wip = await WIPModel.findById(id);
  if (!wip) {
    throw new Error("Not Found: WIP not found");
  }

  const isSale = userRole.indexOf("sale") !== -1;
  const isEngineerLeader = userRole.indexOf("engineer-leader") !== -1;
  const isCablingLeader = userRole.indexOf("cabling-leader") !== -1;
  const isDataCenterLeader = userRole.indexOf("data-center-leader") !== -1;
  const isEngineer = userRole.indexOf("engineer") !== -1;
  const isCabling = userRole.indexOf("cabling") !== -1;
  const isDataCenter = userRole.indexOf("data-center") !== -1;
  const isPM = userRole.indexOf("project-manager") !== -1;

  if (isSale && wip.saleOwner.equals(userId)) {
  } else if (isEngineerLeader && wip.typeEngineer.length !== 0) {
  } else if (isCablingLeader && wip.typeCabling.length !== 0) {
  } else if (isDataCenterLeader && wip.typeDataCenter.length !== 0) {
  } else if (
    isEngineer &&
    (wip.engineerOwner.equals(userId) || wip.engineerConsult.equals(userId) || wip.engineerAdditional.equals(userId))
  ) {
  } else if (
    isCabling &&
    (wip.cablingOwner.equals(userId) || wip.cablingConsult.equals(userId) || wip.cablingAdditional.equals(userId))
  ) {
  } else if (
    isDataCenter &&
    (wip.datacenterOwner.equals(userId) ||
      wip.datacenterConsult.equals(userId) ||
      wip.datacenterAdditional.equals(userId))
  ) {
  } else if (isPM && wip.pmWIP.equals(userId)) {
  } else {
    throw new Error("Forbidden: You are not authorized to make this Delivery Request.");
  }

  const {
    projectId,
    status,
    wipNumber,
    wipName,
    filePO,
    poChecked,
    xoChecked,
    percentageKickoff,
    percentageDelivery,
    percentageImplement,
    percentageDocDelivery,

    pmWIP,
    pmWIPType,

    engineerOwner,
    engineerConsult,
    engineerAdditional,

    cablingOwner,
    cablingConsult,
    cablingAdditional,

    datacenterOwner,
    datacenterConsult,
    datacenterAdditional,

    typeEngineer,
    typeCabling,
    typeDataCenter,

    dateAssigned,
    expectedCompleteDate,
    dateOnProject,
    requestSub,
    subDetail,

    engineerFileUAT,
    engineerFileFinalDiagram,
    engineerFileSignOffDocument,
    engineerFileTrainingDocument,
    engineerFileServiceReport,

    cablingFileUAT,
    cablingFileFinalDiagram,
    cablingFileSignOffDocument,
    cablingFileTrainingDocument,
    cablingFileServiceReport,

    dataCenterFileUAT,
    dataCenterFileFinalDiagram,
    dataCenterFileSignOffDocument,
    dataCenterFileTrainingDocument,
    dataCenterFileServiceReport,

    projectManagerFileUAT,
    projectManagerFileFinalDiagram,
    projectManagerFileSignOffDocument,
    projectManagerFileTrainingDocument,
    projectManagerFileServiceReport,

    saleFileDelivery,
    engineerFileDelivery,
    cablingFileDelivery,
    dataCenterFileDelivery,
    projectManagerFileDelivery,

    requireInternalKickoff,
    siteName,
    siteAddress,
    customerContactPerson,
    customerContactTel,
    dateTimeRequest,
    offeredDetails,
    remark,
    fileDeleted,
  } = payload;

  const duplicateWIP = await WIPModel.findOne({ wipNumber: wipNumber }, { wipNumber: 1 });
  if (duplicateWIP) {
    throw new Error(`Forbidden: WIP Number is duplicate, You already have "${duplicateWIP.wipNumber}"`);
  }

  let commonUpdateWIP = {
    dateOnProject,
    offeredDetails,
    remark,
    lastUpdatedAt: new Date(),
    lastUpdatedBy: actionBy,
  };

  let ownerUpdateWIP = {
    status,
    percentageKickoff,
    percentageDelivery,
    percentageImplement,
    percentageDocDelivery,
  };

  let leaderUpdateWIP = {
    status,
    pmWIP,
    pmWIPType,
  };

  const uniqueRoleUpdates = {
    sale: {
      projectId,
      wipNumber,
      wipName,
      filePO,
      poChecked,
      xoChecked,
      dateAssigned,
      expectedCompleteDate,
      requestSub,
      subDetail,
      requireInternalKickoff,
      siteName,
      siteAddress,
      customerContactPerson,
      customerContactTel,
      dateTimeRequest,
      typeEngineer: typeEngineer?.split(","),
      typeCabling: typeCabling?.split(","),
      typeDataCenter: typeDataCenter?.split(","),
      updatedBySaleAt: new Date(),
      updatedBySaleName: actionBy,
    },
    engineer: {
      updatedByEngineerAt: new Date(),
      updatedByEngineerName: actionBy,
    },
    cabling: {
      updatedByCablingAt: new Date(),
      updatedByCablingName: actionBy,
    },
    "data-center": {
      updatedByDatacenterAt: new Date(),
      updatedByDatacenterName: actionBy,
    },
    "engineer-leader": {
      engineerOwner,
      engineerConsult,
      engineerAdditional,
      updatedEngineerAt: new Date(),
      updatedEngineerBy: actionBy,
    },
    "cabling-leader": {
      cablingOwner,
      cablingConsult,
      cablingAdditional,
      updatedCablingAt: new Date(),
      updatedCablingBy: actionBy,
    },
    "data-center-leader": {
      datacenterOwner,
      datacenterConsult,
      datacenterAdditional,
      updatedDataCenterAt: new Date(),
      updatedDataCenterBy: actionBy,
    },
    "project-manager": { updatedByProjectManagerAt: new Date(), updatedByProjectManagerName: actionBy },
  };
  //for leader and owner problem
  let repetend = 0;

  let updateProp = {};

  Object.keys(uniqueRoleUpdates).forEach((role) => {
    if (userRole.includes(role)) {
      repetend++;
      if (repetend > 1) {
        updateProp = {
          ...updateProp,
          ...(role.includes("sale") ? "" : leaderUpdateWIP),
          ...uniqueRoleUpdates[role],
        };
      } else {
        updateProp = {
          ...commonUpdateWIP,
          ...ownerUpdateWIP,
          ...uniqueRoleUpdates[role],
        };
      }
    }
  });
  //reset
  repetend = 0;

  wip.set(filterNullValues(updateProp, ["pmWIP", "engineerOwner", "cablingOwner", "datacenterOwner"]));

  const allFiles = [
    { file: engineerFileUAT, type: "engineerFileUAT" },
    { file: engineerFileFinalDiagram, type: "engineerFileFinalDiagram" },
    { file: engineerFileSignOffDocument, type: "engineerFileSignOffDocument" },
    { file: engineerFileTrainingDocument, type: "engineerFileTrainingDocument" },
    { file: engineerFileServiceReport, type: "engineerFileServiceReport" },
    { file: cablingFileUAT, type: "cablingFileUAT" },
    { file: cablingFileFinalDiagram, type: "cablingFileFinalDiagram" },
    { file: cablingFileSignOffDocument, type: "cablingFileSignOffDocument" },
    { file: cablingFileTrainingDocument, type: "cablingFileTrainingDocument" },
    { file: cablingFileServiceReport, type: "cablingFileServiceReport" },
    { file: dataCenterFileUAT, type: "dataCenterFileUAT" },
    { file: dataCenterFileFinalDiagram, type: "dataCenterFileFinalDiagram" },
    { file: dataCenterFileSignOffDocument, type: "dataCenterFileSignOffDocument" },
    { file: dataCenterFileTrainingDocument, type: "dataCenterFileTrainingDocument" },
    { file: dataCenterFileServiceReport, type: "dataCenterFileServiceReport" },
    { file: projectManagerFileUAT, type: "projectManagerFileUAT" },
    { file: projectManagerFileFinalDiagram, type: "projectManagerFileFinalDiagram" },
    { file: projectManagerFileSignOffDocument, type: "projectManagerFileSignOffDocument" },
    { file: projectManagerFileTrainingDocument, type: "projectManagerFileTrainingDocument" },
    { file: projectManagerFileServiceReport, type: "projectManagerFileServiceReport" },
    { file: saleFileDelivery, type: "saleFileDelivery" },
    { file: engineerFileDelivery, type: "engineerFileDelivery" },
    { file: cablingFileDelivery, type: "cablingFileDelivery" },
    { file: dataCenterFileDelivery, type: "dataCenterFileDelivery" },
    { file: projectManagerFileDelivery, type: "projectManagerFileDelivery" },
  ];

  for (const { file, type } of allFiles) {
    await handleFileChange(file, wip.projectId, type, fileDeleted, actionBy, wip);
  }

  const project = await Project.findById(wip.projectId, {
    _id: 1,
    projectName: 1,
    saleOwner: 1,
    presaleLeaders: 1,
    presales: 1,
    pmProject: 1,
    customerId: 1,
    cablingLeader: 1,
    cabling: 1,
    dataCenterLeader: 1,
    dataCenter: 1,
    customerIsTemp: 1,
  });

  try {
    const WIPsaved = await wip.save();

    if (typeEngineer?.length > 0 || typeCabling?.length > 0 || typeDataCenter?.length > 0) {
      sendMail({
        event: "Create WIP",
        to: ["4"],
        cc: ["1", "2", "3"],
        project: project,
        wip: wip,
      });
    }

    if (
      engineerOwner ||
      engineerConsult?.length > 0 ||
      engineerAdditional?.length > 0 ||
      cablingOwner ||
      cablingConsult?.length > 0 ||
      cablingAdditional?.length > 0 ||
      datacenterOwner ||
      datacenterConsult?.length > 0 ||
      datacenterAdditional?.length > 0
    ) {
      sendMail({
        event: "Assign WIP Engineer Owner by Engineer Leader",
        to: ["5"],
        cc: ["1", "2", "3", "4"],
        project: project,
        wip: wip,
      });
    }

    if (status == 1) {
      sendMail({
        event: "Complete WIP by Engineer Owner",
        to: ["1"],
        cc: ["2", "3", "4", "5"],
        project: project,
        wip: wip,
      });
    }

    return WIPsaved;
  } catch (err) {
    throw err;
  }
};

const getActivity = async (id, userRole, userId) => {
  const { wipNumber, createdBy, saleOwner } = await WIPModel.findById(id, { wipNumber: 1, createdBy: 1, saleOwner: 1 });

  if (userRole.includes("sale") && !saleOwner.equals(userId)) {
    throw new Error("Forbidden: User does not have access to this WIP");
  }

  const WIPactivity = await ActivityLog.find(
    {
      $or: [
        { endpoint: { $regex: new RegExp(`^/api/wips/[^/]+/${id}$`) } },
        { endpoint: "/api/wips/create", "metaData.wipNumber": wipNumber, username: createdBy },
      ],
    },
    { username: 1, metaData: 1, timestamp: 1, info: 1 }
  );

  const WIPdelivery = await Delivery.find({ wipNumber: `${wipNumber}` }, { createdBy: 1, createdAt: 1 });

  const assignKeys = [
    "pmWIP",
    "engineerOwner",
    "engineerConsult",
    "engineerAdditional",
    "cablingOwner",
    "cablingConsult",
    "cablingAdditional",
    "datacenterOwner",
    "datacenterConsult",
    "datacenterAdditional",
  ];

  const uploadKeys = [
    "engineerFileUAT",
    "engineerFileFinalDiagram",
    "engineerFileSignOffDocument",
    "engineerFileTrainingDocument",
    "engineerFileServiceReport",
    "cablingFileUAT",
    "cablingFileFinalDiagram",
    "cablingFileSignOffDocument",
    "cablingFileTrainingDocument",
    "cablingFileServiceReport",
    "dataCenterFileUAT",
    "dataCenterFileFinalDiagram",
    "dataCenterFileSignOffDocument",
    "dataCenterFileTrainingDocument",
    "dataCenterFileServiceReport",
    "projectManagerFileUAT",
    "projectManagerFileFinalDiagram",
    "projectManagerFileSignOffDocument",
    "projectManagerFileTrainingDocument",
    "projectManagerFileServiceReport",
    "saleFileDelivery",
    "engineerFileDelivery",
    "cablingFileDelivery",
    "dataCenterFileDelivery",
    "projectManagerFileDelivery",
    "fileDeleted",
  ];

  const extractUsernames = async (data) => {
    const returnData = {};

    if (Object.keys(data).length > 0) {
      await Promise.all(
        Object.keys(data).map(async (key) => {
          if (assignKeys.includes(key)) {
            if (Array.isArray(data[key])) {
              if (data[key].length === 0) {
                returnData[activityTemplates[key] || key] = "Unassign";
              } else {
                returnData[activityTemplates[key] || key] = await Promise.all(
                  data[key].map(async (value) => {
                    if (value === null || value.length === 0 || value === undefined) {
                      return "Unassign";
                    }
                    const user = await User.findById(value, { username: 1, nickname: 1 });
                    return user?.displayName;
                  })
                );
              }
            } else {
              if (data[key] === null || data[key].length === 0 || data[key] === undefined) {
                returnData[activityTemplates[key] || key] = "Unassign";
              } else {
                const user = await User.findById(data[key], { username: 1, nickname: 1 });
                returnData[activityTemplates[key] || key] = user?.displayName;
              }
            }
          } else if (key === "fileDeleted" || key === "filePO") {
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
          } else {
            returnData[activityTemplates[key] || key] = data[key];
          }
        })
      );

      return returnData;
    }
    return undefined;
  };

  const formattedWIPactivity = await Promise.all(
    WIPactivity.map(async (wip) => {
      const hasAssignments = wip.metaData && assignKeys.some((key) => wip.metaData[key]);
      const hasFileUploads = wip.metaData && uploadKeys.some((key) => wip.metaData[key]);

      return {
        header:
          wip.info === "POST"
            ? "Create WIP"
            : hasAssignments
            ? "Assign engineer in WIP"
            : hasFileUploads
            ? "Upload file in WIP"
            : "Update WIP data",
        actionBy: wip.username,
        actionAt: wip.timestamp,
        metadata: wip.metaData ? await extractUsernames(wip.metaData) : "",
      };
    })
  );

  const formattedWIPdelivery = WIPdelivery.map((delivery) => ({
    header: "Send delivery request in WIP",
    actionBy: delivery.createdBy,
    actionAt: delivery.createdAt,
  }));

  const response = [...formattedWIPactivity, ...formattedWIPdelivery];
  response.sort((first, second) => new Date(second.actionAt) - new Date(first.actionAt));

  try {
    return response;
  } catch (err) {
    throw err;
  }
};

module.exports = {
  getNewWIPNumber,
  create,
  updateById,
  getByProjectId,
  getById,
  getDataForNewWIP,
  getActivity,
};
