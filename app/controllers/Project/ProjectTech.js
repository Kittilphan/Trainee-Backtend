const ProjectTech = require("../../models/Project/ProjectTech");
const debug = require("debug")("dcsapp:controller:project");
const { payloadVerify } = require("../DataHelper");
const { filterNullValues } = require("../FilterNullValues");
const { handleFileChange } = require("../handleFiles");

exports.updateTechById = async (id, payload, userId) => {
  debug(`ProjectInitial.updateTechById() id=${id} payload=%o`, payload);
  payloadVerify(payload);

  const {
    //presale
    presaleRackSpaceChecked,
    presalePowerConsumptionChecked,
    presalePlugTypeChecked,
    presaleCableConnectorTypeChecked,
    presaleRequestSubChecked,
    presaleSurveyInfoChecked,
    presaleRackSpaceInfo,
    presalePowerConsumptionInfo,
    presalePlugTypeInfo,
    presaleCableConnectorTypeInfo,
    presaleRequestSubInfo,
    presaleSurveyInfoInfo,
    presaleFileDiagram,
    presaleSurveyPicture,
    presaleFileBom,
    presaleFileConfig,
    presaleFileTor,
    presaleFileComply,
    presaleFilePresentation,
    presaleFileProposal,
    presaleFilePoc,
    presaleFileFloorPlan,

    //cabling
    cablingRackSpaceChecked,
    cablingPowerConsumptionChecked,
    cablingPlugTypeChecked,
    cablingCableConnectorTypeChecked,
    cablingRequestSubChecked,
    cablingSurveyInfoChecked,
    cablingRackSpaceInfo,
    cablingPowerConsumptionInfo,
    cablingPlugTypeInfo,
    cablingCableConnectorTypeInfo,
    cablingRequestSubInfo,
    cablingSurveyInfoInfo,
    cablingFileDiagram,
    cablingSurveyPicture,
    cablingFileBom,
    cablingFileConfig,
    cablingFileTor,
    cablingFileComply,
    cablingFilePresentation,
    cablingFileProposal,
    cablingFilePoc,
    cablingFileFloorPlan,

    //dataCenter
    dataCenterRackSpaceChecked,
    dataCenterPowerConsumptionChecked,
    dataCenterPlugTypeChecked,
    dataCenterCableConnectorTypeChecked,
    dataCenterRequestSubChecked,
    dataCenterSurveyInfoChecked,
    dataCenterRackSpaceInfo,
    dataCenterPowerConsumptionInfo,
    dataCenterPlugTypeInfo,
    dataCenterCableConnectorTypeInfo,
    dataCenterRequestSubInfo,
    dataCenterSurveyInfoInfo,
    dataCenterFileDiagram,
    dataCenterSurveyPicture,
    dataCenterFileBom,
    dataCenterFileConfig,
    dataCenterFileTor,
    dataCenterFileComply,
    dataCenterFilePresentation,
    dataCenterFileProposal,
    dataCenterFilePoc,
    dataCenterFileFloorPlan,

    fileDeleted,
    actionBy,
  } = payload;

  const project = await ProjectTech.findById(id);
  if (!project) {
    throw new Error("Project not found");
  }

  let countUpdate = 0;
  if (project.presaleLeaders?.includes(userId) || project.presales?.includes(userId)) {
    countUpdate++;
    let updateProps = {
      presaleRackSpaceChecked,
      presalePowerConsumptionChecked,
      presalePlugTypeChecked,
      presaleCableConnectorTypeChecked,
      presaleRequestSubChecked,
      presaleSurveyInfoChecked,
      presaleRackSpaceInfo,
      presalePowerConsumptionInfo,
      presalePlugTypeInfo,
      presaleCableConnectorTypeInfo,
      presaleRequestSubInfo,
      presaleSurveyInfoInfo,

      updatedByPresaleName: actionBy,
      updatedByPresaleAt: new Date(),
    };

    project.set(filterNullValues(updateProps));

    await handleFileChange(presaleFileDiagram, project, "presaleFileDiagram", fileDeleted, actionBy);
    await handleFileChange(presaleSurveyPicture, project, "presaleSurveyPicture", fileDeleted, actionBy);
    await handleFileChange(presaleFileBom, project, "presaleFileBom", fileDeleted, actionBy);
    await handleFileChange(presaleFileConfig, project, "presaleFileConfig", fileDeleted, actionBy);
    await handleFileChange(presaleFileTor, project, "presaleFileTor", fileDeleted, actionBy);
    await handleFileChange(presaleFileComply, project, "presaleFileComply", fileDeleted, actionBy);
    await handleFileChange(presaleFilePresentation, project, "presaleFilePresentation", fileDeleted, actionBy);
    await handleFileChange(presaleFileProposal, project, "presaleFileProposal", fileDeleted, actionBy);
    await handleFileChange(presaleFilePoc, project, "presaleFilePoc", fileDeleted, actionBy);
    await handleFileChange(presaleFileFloorPlan, project, "presaleFileFloorPlan", fileDeleted, actionBy);
  } // Update by Cabling
  if (project.cabling?.includes(userId) || userId === project.cablingLeader?.toString()) {
    countUpdate++;
    let updateProps = {
      cablingRackSpaceChecked,
      cablingPowerConsumptionChecked,
      cablingPlugTypeChecked,
      cablingCableConnectorTypeChecked,
      cablingRequestSubChecked,
      cablingSurveyInfoChecked,
      cablingRackSpaceInfo,
      cablingPowerConsumptionInfo,
      cablingPlugTypeInfo,
      cablingCableConnectorTypeInfo,
      cablingRequestSubInfo,
      cablingSurveyInfoInfo,
      updatedByCablingName: actionBy,
      updatedByCablingAt: new Date(),
    };

    project.set(filterNullValues(updateProps));

    await handleFileChange(cablingFileDiagram, project, "cablingFileDiagram", fileDeleted, actionBy);
    await handleFileChange(cablingSurveyPicture, project, "cablingSurveyPicture", fileDeleted, actionBy);
    await handleFileChange(cablingFileBom, project, "cablingFileBom", fileDeleted, actionBy);
    await handleFileChange(cablingFileConfig, project, "cablingFileConfig", fileDeleted, actionBy);
    await handleFileChange(cablingFileTor, project, "cablingFileTor", fileDeleted, actionBy);
    await handleFileChange(cablingFileComply, project, "cablingFileComply", fileDeleted, actionBy);
    await handleFileChange(cablingFilePresentation, project, "cablingFilePresentation", fileDeleted, actionBy);
    await handleFileChange(cablingFileProposal, project, "cablingFileProposal", fileDeleted, actionBy);
    await handleFileChange(cablingFilePoc, project, "cablingFilePoc", fileDeleted, actionBy);
    await handleFileChange(cablingFileFloorPlan, project, "cablingFileFloorPlan", fileDeleted, actionBy);
  } // Update by Data Center
  if (userId === project.dataCenter?.toString() || userId === project.dataCenterLeader?.toString()) {
    countUpdate++;
    let updateProps = {
      dataCenterRackSpaceChecked,
      dataCenterPowerConsumptionChecked,
      dataCenterPlugTypeChecked,
      dataCenterCableConnectorTypeChecked,
      dataCenterRequestSubChecked,
      dataCenterSurveyInfoChecked,
      dataCenterRackSpaceInfo,
      dataCenterPowerConsumptionInfo,
      dataCenterPlugTypeInfo,
      dataCenterCableConnectorTypeInfo,
      dataCenterRequestSubInfo,
      dataCenterSurveyInfoInfo,
      updatedByDataCenterName: actionBy,
      updatedByDataCenterAt: new Date(),
    };

    project.set(filterNullValues(updateProps));

    await handleFileChange(dataCenterFileDiagram, project, "dataCenterFileDiagram", fileDeleted, actionBy);
    await handleFileChange(dataCenterSurveyPicture, project, "dataCenterSurveyPicture", fileDeleted, actionBy);
    await handleFileChange(dataCenterFileBom, project, "dataCenterFileBom", fileDeleted, actionBy);
    await handleFileChange(dataCenterFileConfig, project, "dataCenterFileConfig", fileDeleted, actionBy);
    await handleFileChange(dataCenterFileTor, project, "dataCenterFileTor", fileDeleted, actionBy);
    await handleFileChange(dataCenterFileComply, project, "dataCenterFileComply", fileDeleted, actionBy);
    await handleFileChange(dataCenterFilePresentation, project, "dataCenterFilePresentation", fileDeleted, actionBy);
    await handleFileChange(dataCenterFileProposal, project, "dataCenterFileProposal", fileDeleted, actionBy);
    await handleFileChange(dataCenterFilePoc, project, "dataCenterFilePoc", fileDeleted, actionBy);
    await handleFileChange(dataCenterFileFloorPlan, project, "dataCenterFileFloorPlan", fileDeleted, actionBy);
  }
  if (countUpdate === 0) throw new Error("Forbidden: Unauthorized update attempt");

  try {
    const saved = await project.save();
    return saved;
  } catch (error) {
    debug(`ERROR ProjectInitial.updateTechById() id=${id}`, error.message);
    throw error;
  }
};
