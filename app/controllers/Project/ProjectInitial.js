const ProjectInitial = require("../../models/Project/ProjectInitial");
const Project = require("../../models/Project");
const File = require("../../models/File");
const XO = require("../../models/XO");
const debug = require("debug")("dcsapp:controller:project");
const { payloadVerify } = require("../DataHelper");
const { filterNullValues } = require("../FilterNullValues");
const { handleFileChange } = require("../handleFiles");
const { sendMail } = require("../sendMail");

const handleXOUpdates = async (xoNumbers, fileSave, projectId, actionBy) => {
  if (!xoNumbers || !xoNumbers.length) return;

  for (let i = 0; i < xoNumbers.length; i++) {
    if (!xoNumbers[i] || xoNumbers[i] === "undefined") continue;

    const xolist = JSON.parse(xoNumbers[i]);
    const filePOData = fileSave[i] || {};

    for (let xo of xolist) {
      if (xo.isDeleted === 1) {
        await XO.findOneAndUpdate(
          { _id: xo._id, projectId },
          { $set: { isDeleted: 1, filePO: null, projectId: null } }
        );
        continue;
      } else if (xo._id)
        await XO.findOneAndUpdate(
          { _id: xo._id, projectId },
          {
            $set: {
              xoNumber: xo.xoNumber,
              filePO: filePOData,
              vendor: xo.vendor,
              wipId: xo.wipId,
              isDeleted: 0,
              updatedBy: actionBy,
              updatedAt: new Date(),
            },
            $setOnInsert: {
              createdBy: actionBy,
              createdAt: new Date(),
            },
          }
        );
      else {
        const existingXO = await XO.findOne({ xoNumber: xo.xoNumber });
        if (existingXO && (existingXO.filePO === null || Object.keys(existingXO.filePO).length > 0)) {
          await XO.findOneAndUpdate(
            { xoNumber: xo.xoNumber },
            {
              $set: {
                xoNumber: xo.xoNumber,
                filePO: filePOData,
                vendor: xo.vendor,
                projectId: projectId,
                wipId: xo.wipId,
                isDeleted: 0,
                updatedBy: actionBy,
                updatedAt: new Date(),
              },
              $setOnInsert: {
                createdBy: actionBy,
                createdAt: new Date(),
              },
            }
          );
        } else if (existingXO && existingXO.filePO) {
          throw new Error(`XO Number ${xo.xoNumber} already exists and was created by "${existingXO.createdBy}"`);
        } else
          await XO.create({
            projectId: projectId,
            xoNumber: xo.xoNumber,
            filePO: filePOData,
            vendor: xo.vendor,
            wipId: xo.wipId,
            isDeleted: 0,
            createdBy: actionBy,
            createdAt: new Date(),
            updatedBy: actionBy,
            updatedAt: new Date(),
          });
      }
    }
  }
};

exports.add = async (payload) => {
  debug(`ProjectInitial.add() payload=%o`, payload);
  payloadVerify(payload);

  if (typeof payload.customer === "string") payload.customer = JSON.parse(payload.customer);

  const {
    customer,
    projectName,
    projectCode,
    description,
    scopeOfWork,
    outOfWork,
    remark,
    pmProjectStatus,
    pmProjectRemark,
    presaleLeaders,
    cablingLeader,
    dataCenterLeader,
    actionBy,
    saleOwner,
    filePO,
    fileQuotation,
    fileOther,
    presaleFileBom,
    presaleFileTor,

    xoNumbers,
    smg,

    remarkPO,
  } = payload;

  // Helper function to differentiate between files and images

  const projectProps = {
    projectName,
    projectCode,
    description,
    scopeOfWork,
    outOfWork,
    remark,
    customerId: customer?._id,
    customerIsTemp: customer?.isTemp,
    pmProjectStatus,
    pmProjectRemark,
    presaleLeaders,
    cablingLeader,
    dataCenterLeader,
    createdBy: actionBy,
    updatedBySaleName: actionBy,
    updatedBySaleAt: new Date(),
    lastUpdatedBy: actionBy,
    saleOwner,
    smg,
  };

  if (xoNumbers && xoNumbers.length) {
    for (let i = 0; i < xoNumbers.length; i++) {
      if (!xoNumbers[i] || xoNumbers[i] === "undefined") continue;
      const xolist = JSON.parse(xoNumbers[i]);
      for (let xo of xolist) {
        if (xo.isDeleted === 1) continue;
        const existingXO = await XO.findOne({ xoNumber: xo.xoNumber, filePO: { $exists: true, $ne: null } });
        if (existingXO) {
          throw new Error(`XO Number ${xo.xoNumber} already exists and was created by "${existingXO?.createdBy}"`);
        }
      }
    }
  }

  const projectInitial = new ProjectInitial(filterNullValues(projectProps));

  try {
    const savedProject = await projectInitial.save();
    if (remarkPO)
      (filePO || []).forEach((file, index) => {
        const remark = remarkPO[index] || "";
        filePO[index].remark = remark;
      });

    await handleFileChange(fileQuotation, savedProject, "fileQuotation", [], actionBy);
    await handleFileChange(presaleFileBom, savedProject, "presaleFileBom", [], actionBy);
    await handleFileChange(presaleFileTor, savedProject, "presaleFileTor", [], actionBy);
    await handleFileChange(fileOther, savedProject, "fileOther", [], actionBy);
    const fileSave = await handleFileChange(filePO, savedProject, "filePO", [], actionBy);

    await handleXOUpdates(xoNumbers, fileSave, savedProject._id, actionBy);

    if ((presaleLeaders?.length > 0 && presaleLeaders[0] !== "") || cablingLeader || dataCenterLeader)
      savedProject.state = savedProject.state > 1 ? savedProject.state : 1;

    const result = await savedProject.save();

    if ((presaleLeaders?.length > 0 && presaleLeaders[0] !== "") || cablingLeader || dataCenterLeader)
      sendMail({ event: "Request Presale", to: ["2"], cc: ["1"], project: result });

    if (pmProjectStatus === "1") sendMail({ event: "Request PM Project", to: ["7"], cc: ["1"], project: result });

    return result;
  } catch (error) {
    debug(`ERROR ProjectInitial.add()`, error.message);
    throw error;
  }
};

exports.updateInitialById = async (id, payload, userId, userRoles) => {
  debug(`ProjectInitial.updateInitialById() id=${id} payload=%o`, payload);
  payloadVerify(payload);

  let {
    description,
    scopeOfWork,
    outOfWork,
    remark,

    projectName,
    projectCode,
    state,
    pmProjectStatus,
    pmProjectRemark,
    pmProject,
    presaleLeaders,
    cablingLeader,
    dataCenterLeader,
    projectStartAt,
    projectEndAt,
    contractStartAt,
    contractEndAt,
    filePO,
    fileQuotation,
    fileOther,
    presaleFileBom,
    presaleFileTor,
    xoNumbers,

    presales,
    cabling,
    dataCenter,
    smg,

    fileDeleted,
    remarkPO,
    actionBy,
  } = payload;

  const defaultProps = { description, scopeOfWork, outOfWork, remark, lastUpdatedBy: actionBy };

  const project = await ProjectInitial.findById(id);
  if (!project) {
    throw new Error("Not Found: Project not found");
  }

  let countUpdate = 0;
  // Update by Sale
  if (userId === project.saleOwner.toString()) {
    countUpdate++;
    let customer = payload.customer;
    if (typeof customer === "string") {
      customer = JSON.parse(customer);
    }
    const saleProps = filterNullValues({
      projectName,
      projectCode,
      customerId: customer?._id,
      customerIsTemp: customer?.isTemp,
      pmProjectStatus,
      pmProjectRemark,
      presaleLeaders,
      cablingLeader,
      dataCenterLeader,
      smg,
      projectStartAt,
      projectEndAt,
      contractStartAt,
      contractEndAt,
      ...defaultProps,
    });

    if (saleProps.presaleLeaders?.length > 0 || saleProps.cablingLeader || saleProps.dataCenterLeader)
      saleProps.state = project.state > 1 ? state : 1;
    project.set({
      ...saleProps,
      updatedBySaleName: actionBy,
      updatedBySaleAt: new Date(),
    });

    await handleFileChange(fileQuotation, project, "fileQuotation", fileDeleted, actionBy);
    await handleFileChange(presaleFileBom, project, "presaleFileBom", fileDeleted, actionBy);
    await handleFileChange(presaleFileTor, project, "presaleFileTor", fileDeleted, actionBy);
    await handleFileChange(fileOther, project, "fileOther", fileDeleted, actionBy);
    const fileSave = await handleFileChange(filePO, project, "filePO", fileDeleted, actionBy);

    if (xoNumbers && xoNumbers.length) {
      for (let i = 0; i < xoNumbers.length; i++) {
        if (!xoNumbers[i] || xoNumbers[i] === "undefined") continue;
        const xolist = JSON.parse(xoNumbers[i]);
        for (let xo of xolist) {
          if (xo.isDeleted === 1) continue;
          const existingXO = await XO.findOne({ xoNumber: xo.xoNumber, filePO: { $exists: true, $ne: null } });
          if (existingXO && existingXO.projectId?.toString() !== id) {
            throw new Error(`XO Number ${xo.xoNumber} already exists and was created by "${existingXO?.createdBy}"`);
          }
        }
      }
    }

    await handleXOUpdates(xoNumbers, fileSave, project._id, actionBy);
    if (remarkPO) {
      const updatePromises = (project.filePO || []).map((file, index) => {
        if (remarkPO[index]) {
          // file model because picture store only survey now
          return File.findByIdAndUpdate(file.reference, { remark: remarkPO[index] });
        }
        return null;
      });
      await Promise.all(updatePromises.filter(Boolean));
    }

    if (saleProps.pmProjectStatus === "1") sendMail({ event: "Request PM Project", to: ["7"], cc: ["1"], project });
    if (saleProps.presaleLeaders?.length > 0 || saleProps.cablingLeader || saleProps.dataCenterLeader)
      sendMail({ event: "Request Presale", to: ["2"], cc: ["1"], project });
  } // Update by Presale
  if (project.presaleLeaders?.includes(userId) || project.presales?.includes(userId)) {
    countUpdate++;
    let updateProps = {
      ...defaultProps,
      updatedByPresaleName: actionBy,
      updatedByPresaleAt: new Date(),
    };
    if (project.presaleLeaders?.includes(userId)) {
      updateProps.presales = presales;
    }
    project.set(filterNullValues(updateProps));

    if (updateProps.presales?.length > 0 && presales[0] !== "")
      sendMail({ event: "Assign Presale Owner", to: ["3"], cc: ["2", "1"], project });
  } // Update by Cabling
  if (project.cabling?.includes(userId) || userId === project.cablingLeader?.toString()) {
    countUpdate++;
    let updateProps = {
      ...defaultProps,
      updatedByCablingName: actionBy,
      updatedByCablingAt: new Date(),
    };
    if (userId === project.cablingLeader?.toString()) {
      updateProps.cabling = cabling;
    }

    project.set(filterNullValues(updateProps));

    if (updateProps.cabling?.length > 0 && cabling[0] !== "")
      sendMail({ event: "Assign Presale Owner", to: ["3"], cc: ["2", "1"], project });
  } // Update by Data Center
  if (userId === project.dataCenter?.toString() || userId === project.dataCenterLeader?.toString()) {
    countUpdate++;
    let updateProps = {
      ...defaultProps,
      updatedByDataCenterName: actionBy,
      updatedByDataCenterAt: new Date(),
    };

    if (project.dataCenterLeader?.toString() === userId) {
      updateProps.dataCenter = dataCenter;
    }

    project.set(filterNullValues(updateProps));

    if (updateProps.dataCenter?.length > 0 && dataCenter[0] !== "")
      sendMail({ event: "Assign Presale Owner", to: ["3"], cc: ["2", "1"], project });
  }
  if (project.pmProjectStatus && userRoles.includes("project-manager-leader")) {
    countUpdate++;
    let updateProps = {
      pmProject,
      pmProjectStatus,
      pmProjectRemark,
      ...defaultProps,
      updatedByDataCenterName: actionBy,
      updatedByDataCenterAt: new Date(),
    };

    project.set(filterNullValues(updateProps));

    if (updateProps.pmProject > 0) sendMail({ event: "Assign PM Project", to: ["2"], cc: ["1"], project });
  }
  if (countUpdate === 0) throw new Error("Forbidden: Unauthorized update attempt");

  try {
    const saved = await project.save();
    return saved;
  } catch (error) {
    debug(`ERROR ProjectInitial.updateInitialById() id=${id}`, error.message);
    throw error;
  }
};
