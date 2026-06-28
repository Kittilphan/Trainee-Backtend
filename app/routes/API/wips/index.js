const express = require("express");
const router = express.Router();
const upload = require("../../../libs/FileMulter");
const logUserActivity = require("../../../libs/LogUserActivity");

const { PermissionAuth } = require("../../../libs/PermissonAuth");
const WIP = require("../../../controllers/WIP");
const { translateDBErrorMessage } = require("../../../controllers/DataHelper");

const handleError = (res, message, err) => {
  console.error(message, err.message);
  res.status(500).json({ error: err.message });
};

router.get("/new-wipNumber", logUserActivity, (req, res) => {
  WIP.getNewWIPNumber()
    .then((newWIPNumber) => res.json({ newWIPNumber }))
    .catch((err) => handleError(res, `ERROR WIP.getNewWIPId()`, translateDBErrorMessage(err)));
});

router.get("/project/:projectid", logUserActivity, (req, res) => {
  const { projectid } = req.params;
  let userId = req?.user ? req.user?._id : null;
  let userRoles = req?.user ? req.user?.roles : null;
  WIP.getByProjectId(projectid, userId, userRoles)
    .then((wips) => res.json(wips))
    .catch((err) => handleError(res, `ERROR WIP.getByProjectId() id=${projectid}`, translateDBErrorMessage(err)));
});

router.get("/:id", logUserActivity, (req, res) => {
  const { id } = req?.params;
  let userId = req?.user ? req.user?._id : null;
  let userRoles = req?.user ? req.user?.roles : null;
  WIP.getById(id, userId, userRoles)
    .then((wip) => res.json(wip))
    .catch((err) => {
      console.error(`ERROR WIP.getById() id=${id}`, err.message);
      if (err.message.startsWith("Forbidden")) {
        return res.status(403).json({ message: err.message });
      } else if (err.message.startsWith("Not Found")) {
        return res.status(404).json({ message: err.message });
      }
      res.status(500).json({ message: "Internal Server Error" });
    });
});

router.get("/newWIP/:id", logUserActivity, (req, res) => {
  const { id } = req?.params;
  let userId = req?.user ? req.user?._id : null;
  let userRoles = req?.user ? req.user?.roles : null;
  WIP.getDataForNewWIP(id, userId, userRoles)
    .then((wip) => res.json(wip))
    .catch((err) => {
      console.error(`ERROR WIP.getDataForNewWIP() id=${id}`, err.message);
      if (err.message.startsWith("Forbidden")) {
        return res.status(403).json({ message: err.message });
      } else if (err.message.startsWith("Not Found")) {
        return res.status(404).json({ message: err.message });
      }
      res.status(500).json({ message: "Internal Server Error" });
    });
});

router.get("/activity-log/:id/", logUserActivity, (req, res) => {
  const { id } = req.params;
  let userRole = req?.user ? req.user?.roles : null;
  let userId = req?.user ? req.user?._id : null;
  WIP.getActivity(id, userRole, userId)
    .then((wips) => res.json(wips))
    .catch((err) => handleError(res, `ERROR WIP.getActivity() id=${id}`, translateDBErrorMessage(err)));
});

router.post("/create", logUserActivity, upload.none(), PermissionAuth({ roles: ["sale"] }), (req, res) => {
  let actionBy = req?.user ? req.user?.username : null;
  let userRole = req?.user ? req.user?.roles : null;
  let userId = req?.user ? req.user?._id : null;
  const payload = { ...req.body, ...req.files };
  WIP.create(payload, actionBy, userRole, userId)
    .then((createdWIP) => res.status(201).json(createdWIP))
    .catch((err) => {
      if (err.message.startsWith("Forbidden")) {
        return res.status(403).json({ message: err.message });
      } else if (err.message.startsWith("Not Found")) {
        return res.status(404).json({ message: err.message });
      }
      res.status(500).json({ message: "Internal Server Error" });
    });
});

router.patch(
  "/update/:id",
  upload.fields([
    { name: "engineerFileUAT", maxCount: 10 },
    { name: "engineerFileFinalDiagram", maxCount: 10 },
    { name: "engineerFileSignOffDocument", maxCount: 10 },
    { name: "engineerFileTrainingDocument", maxCount: 10 },
    { name: "engineerFileServiceReport", maxCount: 10 },

    { name: "cablingFileUAT", maxCount: 10 },
    { name: "cablingFileFinalDiagram", maxCount: 10 },
    { name: "cablingFileSignOffDocument", maxCount: 10 },
    { name: "cablingFileTrainingDocument", maxCount: 10 },
    { name: "cablingFileServiceReport", maxCount: 10 },

    { name: "dataCenterFileUAT", maxCount: 10 },
    { name: "dataCenterFileFinalDiagram", maxCount: 10 },
    { name: "dataCenterFileSignOffDocument", maxCount: 10 },
    { name: "dataCenterFileTrainingDocument", maxCount: 10 },
    { name: "dataCenterFileServiceReport", maxCount: 10 },

    { name: "projectManagerFileUAT", maxCount: 10 },
    { name: "projectManagerFileFinalDiagram", maxCount: 10 },
    { name: "projectManagerFileSignOffDocument", maxCount: 10 },
    { name: "projectManagerFileTrainingDocument", maxCount: 10 },
    { name: "projectManagerFileServiceReport", maxCount: 10 },

    { name: "saleFileDelivery", maxCount: 10 },
    { name: "engineerFileDelivery", maxCount: 10 },
    { name: "cablingFileDelivery", maxCount: 10 },
    { name: "dataCenterFileDelivery", maxCount: 10 },
    { name: "projectManagerFileDelivery", maxCount: 10 },
  ]),
  logUserActivity,
  PermissionAuth({
    roles: [
      "sale",
      "engineer-leader",
      "cabling-leader",
      "data-center-leader",
      "engineer",
      "cabling",
      "data-center",
      "project-manager",
    ],
  }),
  (req, res) => {
    const { id } = req?.params;
    let actionBy = req?.user ? req.user?.username : null;
    let userRole = req?.user ? req.user?.roles : null;
    let userId = req?.user ? req.user?._id : null;
    const payload = { ...req.body, ...req.files };
    WIP.updateById(id, payload, actionBy, userRole, userId)
      .then((updatedWip) => res.json(updatedWip))
      .catch((err) => {
        if (err.message.startsWith("Forbidden")) {
          return res.status(403).json({ message: err.message });
        } else if (err.message.startsWith("Not Found")) {
          return res.status(404).json({ message: err.message });
        }
        res.status(500).json({ message: "Internal Server Error" });
      });
  }
);

module.exports = router;
