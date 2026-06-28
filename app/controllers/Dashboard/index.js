const mongoose = require("mongoose");
const Project = require("../../models/Project");
const User = require("../../models/User");
const projectController = require("../Project");
const WIP = require("../../models/WIP");
const { processFilters } = require("../ProcessFilters");

exports.getProjectSummary = async (props = {}, userId, userRoles) => {
  props.fields = {
    projectName: 1,
    // pmProject: "$pmProject.username",
    "pmProject.username": 1,
    "pmProject.nickname": 1,
    contractEndAt: 1,
    presales: 1,
    cabling: 1,
    dataCenter: 1,
    createdAt: 1,
  };

  const isSale = userRoles.includes("sale");
  const isPresaleLeader = userRoles.includes("presale-leader");
  const isCablingLeader = userRoles.includes("cabling-leader");
  const isDataCenterLeader = userRoles.includes("data-center-leader");
  const isPresale = userRoles.includes("presale");
  const isCabling = userRoles.includes("cabling");
  const isDataCenter = userRoles.includes("data-center");

  if (isSale) props.filter = [{ field: "saleOwner", operator: "is", value: userId }];
  if (isPresaleLeader) props.filter = [{ field: "presaleLeaders", operator: "not", value: [] }];
  if (isCablingLeader) props.filter = [{ field: "cablingLeader", operator: "not", value: null }];
  if (isDataCenterLeader) props.filter = [{ field: "dataCenterLeader", operator: "not", value: null }];
  if (isPresale && !isPresaleLeader) props.filter = [{ field: "presales", operator: "containsAnyOf", value: [userId] }];
  if (isCabling && !isCablingLeader) props.filter = [{ field: "cabling", operator: "containsAnyOf", value: [userId] }];
  if (isDataCenter && !isDataCenterLeader)
    props.filter = [{ field: "dataCenter", operator: "containsAnyOf", value: [userId] }];
  props.filter.push({ field: "state", operator: "isAnyOf", value: [0, 1, 2] });

  try {
    let { projects } = await projectController.list(props, userId);

    projects = projects.map((projects) => {
      const { projectName, contractEndAt, presales, cabling, dataCenter, createdAt } = projects;
      let status = 0;
      if (isPresaleLeader && presales.length > 0) status = 1;
      else if (isCablingLeader && cabling.length > 0) status = 1;
      else if (isDataCenterLeader && dataCenter.length > 0) status = 1;
      else if (isSale && (presales.length > 0 || cabling.length > 0 || dataCenter.length > 0)) status = 1;

      let owner = undefined;
      if (isPresale && presales.length > 0) owner = presales[0];
      else if (isCabling && cabling.length > 0) owner = cabling[0];
      else if (isDataCenter && dataCenter.length > 0) owner = dataCenter[0];
      else if (isSale && (presales.length > 0 || cabling.length > 0 || dataCenter.length > 0)) status = 1;

      const createdDate = new Date(createdAt);
      const now = new Date();
      const diffTime = Math.abs(now - createdDate); // Difference in milliseconds
      const days = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      const toTitleCase = (str) => {
        return str.replace(/\w\S*/g, (text) => text.charAt(0).toUpperCase() + text.substring(1).toLowerCase());
      };

      return {
        name: projectName,
        owner: owner ? `${toTitleCase(owner.username)} (${toTitleCase(owner.nickname)})` : undefined,
        dueDate: contractEndAt,
        status,
        days,
      };
    });

    return projects;
  } catch (error) {
    throw error;
  }
};

exports.getWorkload = async (props = {}, userId, userRoles) => {
  try {
    const isPresaleLeader = userRoles.includes("presale-leader");
    const isEngineerLeader = userRoles.includes("engineer-leader");
    const isCablingLeader = userRoles.includes("cabling-leader");
    const isDataCenterLeader = userRoles.includes("data-center-leader");
    const isPresale = userRoles.includes("presale");
    const isEngineer = userRoles.includes("engineer");
    const isCabling = userRoles.includes("cabling");
    const isDataCenter = userRoles.includes("data-center");

    let match = { _id: new mongoose.Types.ObjectId(userId) };
    let roles = [];

    if (isPresaleLeader || isPresale) roles.push("presale");
    if (isEngineerLeader || isEngineer) roles.push("engineer");
    if (isCablingLeader || isCabling) roles.push("cabling");
    if (isDataCenterLeader || isDataCenter) roles.push("data-center");

    // Leaders can see all users in their roles
    if (isPresaleLeader || isEngineerLeader || isCablingLeader || isDataCenterLeader) {
      match.roles = { $in: roles };
      delete match._id; // Remove userId filtering for leaders
    }

    let projectLookup = [];
    let wipLookup = [];
    if (isPresale) {
      projectLookup.push({
        $lookup: {
          from: "projects",
          localField: "_id",
          foreignField: "presales",
          as: "presaleProjects",
        },
      });
    }
    if (isEngineer) {
      wipLookup.push(
        {
          $lookup: {
            from: "wips",
            localField: "_id",
            foreignField: "engineerOwner",
            as: "engineerOwnerCount",
          },
        },
        {
          $lookup: {
            from: "wips",
            localField: "_id",
            foreignField: "engineerConsult",
            as: "engineerConsultCount",
          },
        },
        {
          $lookup: {
            from: "wips",
            localField: "_id",
            foreignField: "engineerAdditional",
            as: "engineerAdditionalCount",
          },
        }
      );
    }
    if (isCabling) {
      projectLookup.push({
        $lookup: {
          from: "projects",
          localField: "_id",
          foreignField: "cabling",
          as: "cablingProjects",
        },
      });
      wipLookup.push(
        {
          $lookup: {
            from: "wips",
            localField: "_id",
            foreignField: "cablingOwner",
            as: "cablingOwnerCount",
          },
        },
        {
          $lookup: {
            from: "wips",
            localField: "_id",
            foreignField: "cablingConsult",
            as: "cablingConsultCount",
          },
        },
        {
          $lookup: {
            from: "wips",
            localField: "_id",
            foreignField: "cablingAdditional",
            as: "cablingAdditionalCount",
          },
        }
      );
    }
    if (isDataCenter) {
      projectLookup.push({
        $lookup: {
          from: "projects",
          localField: "_id",
          foreignField: "dataCenter",
          as: "dataCenterProjects",
        },
      });
      wipLookup.push(
        {
          $lookup: {
            from: "wips",
            localField: "_id",
            foreignField: "dataCenterOwner",
            as: "dataCenterOwnerCount",
          },
        },
        {
          $lookup: {
            from: "wips",
            localField: "_id",
            foreignField: "dataCenterConsult",
            as: "dataCenterConsultCount",
          },
        },
        {
          $lookup: {
            from: "wips",
            localField: "_id",
            foreignField: "dataCenterAdditional",
            as: "dataCenterAdditionalCount",
          },
        }
      );
    }

    const projectPipeline = [
      {
        $match: match,
      },
      {
        $project: {
          username: 1,
          nickname: 1,
        },
      },
      ...projectLookup,
      ...wipLookup,
      // make display name
      {
        $addFields: {
          formattedUsername: {
            $concat: [
              { $toUpper: { $substr: ["$username", 0, 1] } },
              { $toLower: { $substr: ["$username", 1, { $strLenCP: "$username" }] } },
            ],
          },
          formattedNickname: {
            $concat: [
              { $toUpper: { $substr: ["$nickname", 0, 1] } },
              { $toLower: { $substr: ["$nickname", 1, { $strLenCP: "$nickname" }] } },
            ],
          },
        },
      },
      {
        $addFields: {
          displayName: {
            $concat: ["$formattedUsername", " (", "$formattedNickname", ")"],
          },
        },
      },
      {
        $project: {
          _id: 0,
          displayName: 1,
          projects: {
            $add: [
              { $size: { $ifNull: ["$presaleProjects", []] } },
              { $size: { $ifNull: ["$cablingProjects", []] } },
              { $size: { $ifNull: ["$dataCenterProjects", []] } },
            ],
          },
          wips: {
            $add: [
              { $size: { $ifNull: ["$engineerOwnerCount", []] } },
              { $size: { $ifNull: ["$engineerConsultCount", []] } },
              { $size: { $ifNull: ["$engineerAdditionalCount", []] } },
              { $size: { $ifNull: ["$cablingOwnerCount", []] } },
              { $size: { $ifNull: ["$cablingConsultCount", []] } },
              { $size: { $ifNull: ["$cablingAdditionalCount", []] } },
              { $size: { $ifNull: ["$dataCenterOwnerCount", []] } },
              { $size: { $ifNull: ["$dataCenterConsultCount", []] } },
              { $size: { $ifNull: ["$dataCenterAdditionalCount", []] } },
            ],
          },
        },
      },
    ];

    const workload = await User.aggregate(projectPipeline);

    return workload;
  } catch (error) {
    console.error("Error fetching workload:", error);
  }
};

exports.getWIPSummary = async (userId, userRoles) => {
  const processWIPList = async (wipList, status) => {
    const wips = [];

    for (const wip of wipList) {
      const hasEngineerData =
        wip?.engineerOwner ||
        (wip?.engineerConsult && wip?.engineerConsult.length > 0) ||
        (wip?.engineerAdditional && wip?.engineerAdditional.length > 0);
      const hasCablingData =
        wip?.cablingOwner ||
        (wip?.cablingConsult && wip?.cablingConsult.length > 0) ||
        (wip?.cablingAdditional && wip?.cablingAdditional.length > 0);
      const hasDatacenterData =
        wip?.datacenterOwner ||
        (wip?.datacenterConsult && wip?.datacenterConsult.length > 0) ||
        (wip?.datacenterAdditional && wip?.datacenterAdditional.length > 0);

      wips.push({
        name: wip.wipNumber,
        owner: wip?.engineerOwner
          ? wip.engineerOwner.displayName
          : wip?.cablingOwner
          ? wip?.cablingOwner?.displayName
          : wip?.datacenterOwner?.displayName,
        dueDate: wip.expectedCompleteDate,
        status:
          status !== undefined
            ? status
            : (wip?.typeEngineer && wip?.typeEngineer.length > 0 && hasEngineerData) ||
              (wip?.typeCabling && wip?.typeCabling.length > 0 && hasCablingData) ||
              (wip?.typeDataCenter && wip?.typeDataCenter.length > 0 && hasDatacenterData)
            ? 1
            : 0,
        days: Math.floor((new Date() - new Date(wip.dateAssigned)) / (1000 * 60 * 60 * 24)) + 1,
      });
    }

    return wips;
  };

  try {
    let wipList = [];
    let status;

    if (userRoles.includes("sale")) {
      wipList = await WIP.find(
        { saleOwner: userId, status: 0 },
        {
          dateAssigned: 1,
          expectedCompleteDate: 1,
          wipNumber: 1,
          typeEngineer: 1,
          engineerOwner: 1,
          engineerConsult: 1,
          engineerAdditional: 1,
          typeCabling: 1,
          cablingOwner: 1,
          cablingConsult: 1,
          cablingAdditional: 1,
          typeDataCenter: 1,
          datacenterOwner: 1,
          datacenterConsult: 1,
          datacenterAdditional: 1,
        }
      ).populate([
        { path: "engineerOwner", select: "displayName username nickname" },
        { path: "cablingOwner", select: "displayName username nickname" },
        { path: "datacenterOwner", select: "displayName username nickname" },
      ]);
    } else if (userRoles.includes("engineer-leader")) {
      wipList = await WIP.find(
        { typeEngineer: { $exists: true, $ne: [] }, status: 0 },
        {
          dateAssigned: 1,
          expectedCompleteDate: 1,
          wipNumber: 1,
          engineerOwner: 1,
          engineerConsult: 1,
          engineerAdditional: 1,
          typeEngineer: 1,
          cablingOwner: 1,
          datacenterOwner: 1,
        }
      ).populate([
        { path: "engineerOwner", select: "displayName username nickname" },
        { path: "cablingOwner", select: "displayName username nickname" },
        { path: "datacenterOwner", select: "displayName username nickname" },
      ]);
    } else if (userRoles.includes("cabling-leader")) {
      wipList = await WIP.find(
        { typeCabling: { $exists: true, $ne: [] }, status: 0 },
        {
          dateAssigned: 1,
          expectedCompleteDate: 1,
          wipNumber: 1,
          cablingOwner: 1,
          cablingConsult: 1,
          cablingAdditional: 1,
          typeCabling: 1,
          engineerOwner: 1,
          datacenterOwner: 1,
        }
      ).populate([
        { path: "engineerOwner", select: "displayName username nickname" },
        { path: "cablingOwner", select: "displayName username nickname" },
        { path: "datacenterOwner", select: "displayName username nickname" },
      ]);
    } else if (userRoles.includes("data-center-leader")) {
      wipList = await WIP.find(
        { typeDataCenter: { $exists: true, $ne: [] }, status: 0 },
        {
          dateAssigned: 1,
          expectedCompleteDate: 1,
          wipNumber: 1,
          datacenterOwner: 1,
          datacenterConsult: 1,
          datacenterAdditional: 1,
          typeDataCenter: 1,
          engineerOwner: 1,
          cablingOwner: 1,
        }
      ).populate([
        { path: "engineerOwner", select: "displayName username nickname" },
        { path: "cablingOwner", select: "displayName username nickname" },
        { path: "datacenterOwner", select: "displayName username nickname" },
      ]);
    } else if (userRoles.includes("engineer")) {
      wipList = await WIP.find(
        {
          $or: [{ engineerOwner: userId }, { engineerConsult: userId }, { engineerAdditional: userId }],
          status: 0,
        },
        {
          dateAssigned: 1,
          expectedCompleteDate: 1,
          wipNumber: 1,
          engineerOwner: 1,
          cablingOwner: 1,
          datacenterOwner: 1,
        }
      ).populate([
        { path: "engineerOwner", select: "displayName username nickname" },
        { path: "cablingOwner", select: "displayName username nickname" },
        { path: "datacenterOwner", select: "displayName username nickname" },
      ]);
      status = 1;
    } else if (userRoles.includes("cabling")) {
      wipList = await WIP.find(
        {
          $or: [{ cablingOwner: userId }, { cablingConsult: userId }, { cablingAdditional: userId }],
          status: 0,
        },
        {
          dateAssigned: 1,
          expectedCompleteDate: 1,
          wipNumber: 1,
          engineerOwner: 1,
          cablingOwner: 1,
          datacenterOwner: 1,
        }
      ).populate([
        { path: "engineerOwner", select: "displayName username nickname" },
        { path: "cablingOwner", select: "displayName username nickname" },
        { path: "datacenterOwner", select: "displayName username nickname" },
      ]);
      status = 1;
    } else if (userRoles.includes("data-center")) {
      wipList = await WIP.find(
        {
          $or: [{ datacenterOwner: userId }, { datacenterConsult: userId }, { datacenterAdditional: userId }],
          status: 0,
        },
        {
          dateAssigned: 1,
          expectedCompleteDate: 1,
          wipNumber: 1,
          engineerOwner: 1,
          cablingOwner: 1,
          datacenterOwner: 1,
        }
      ).populate([
        { path: "engineerOwner", select: "displayName username nickname" },
        { path: "cablingOwner", select: "displayName username nickname" },
        { path: "datacenterOwner", select: "displayName username nickname" },
      ]);
      status = 1;
    }

    const wips = await processWIPList(wipList, status);
    return wips;
  } catch (error) {
    throw error;
  }
};
