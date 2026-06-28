const express = require("express");
const router = express.Router();
const logUserActivity = require("../../../libs/LogUserActivity");
const upload = require("../../../libs/FileMulter");

const Project = require("../../../controllers/Project");
const ProjectInitial = require("../../../controllers/Project/ProjectInitial");
const ProjectTech = require("../../../controllers/Project/ProjectTech");
const { translateDBErrorMessage } = require("../../../controllers/DataHelper");
const { PermissionAuth } = require("../../../libs/PermissonAuth");

const uploadFields = require("../../../utils/upload/uploadFields");

router.get("/", logUserActivity, (req, res) => {
  let isSale = req?.user?.roles.includes("sale");
  let userId = isSale ? req.user?._id : null;

  const fields = req.query?.fields ? JSON.parse(req.query?.fields) : {};

  Project.list(fields, userId)
    .then((projects) => res.json(projects))
    .catch((err) => {
      console.error(`ERROR Project.list()`, err.message);
      res.status(500).json(null);
    });
});

router.get("/:id", logUserActivity, (req, res) => {
  let isSale = req?.user?.roles.includes("sale");
  let userId = isSale ? req.user?._id : null;

  const { id } = req.params;
  Project.getById(id, {}, userId)
    .then((project) => {
      res.json(project);
    })
    .catch((err) => {
      console.error(`ERROR Project.getById() id=${id}`, err.message);
      if (err.message.startsWith("Forbidden")) {
        return res.status(403).json({ message: err.message });
      } else if (err.message.startsWith("Not Found")) {
        return res.status(404).json({ message: err.message });
      }
      res.status(500).json({ message: "Internal Server Error" });
    });
});

router.post(
  "/initial",
  PermissionAuth({ roles: ["sale"] }),
  upload.fields(uploadFields),
  logUserActivity,
  (req, res) => {
    let actionBy = req?.user ? req.user?.username : null;
    let userId = req?.user ? req.user?._id : null;

    const payload = {
      ...req.body,
      ...req.files,
      actionBy,
      saleOwner: userId,
    };

    ProjectInitial.add(payload)
      .then((project) => {
        if (!project) throw new Error("empty response");
        res.json(project);
      })
      .catch((err) => {
        const error = translateDBErrorMessage(err);
        console.error(`ERROR Project.add()`, error);
        res.status(500).json({ error });
      });
  }
);

router.patch(
  "/initial/:id",
  PermissionAuth({
    roles: [
      "sale",
      "presale-leader",
      "cabling-leader",
      "data-center-leader",
      "presale",
      "cabling",
      "data-center",
      "project-manager-leader",
    ],
  }),
  upload.fields(uploadFields),
  logUserActivity,
  (req, res) => {
    const { id } = req.params;
    let actionBy = req?.user ? req.user?.username : null;
    let userId = req?.user ? req.user?._id : null;
    let userRoles = req?.user ? req.user?.roles : null;
    const payload = {
      ...req.body,
      ...req.files,
      actionBy,
    };
    ProjectInitial.updateInitialById(id, payload, userId, userRoles)
      .then((projectInit) => {
        if (!projectInit) throw new Error("empty response");
        res.json(projectInit);
      })
      .catch((err) => {
        const error = translateDBErrorMessage(err);
        console.error(`ERROR ProjectInitial.updateInitialById() id=${id}`, error.message);
        if (err.message.startsWith("Forbidden")) {
          return res.status(403).json({ message: err.message });
        } else if (err.message.startsWith("Not Found")) {
          return res.status(404).json({ message: err.message });
        }
        res.status(500).json({ error });
      });
  }
);

router.patch("/tech/:id", upload.fields(uploadFields), logUserActivity, (req, res) => {
  const { id } = req.params;
  let actionBy = req?.user ? req.user?.username : null;
  let userId = req?.user ? req.user?._id : null;
  ProjectTech.updateTechById(id, { ...req.body, ...req.files, actionBy }, userId)
    .then((projectTech) => {
      if (!projectTech) throw new Error("empty response");
      res.json(projectTech);
    })
    .catch((err) => {
      const error = translateDBErrorMessage(err);
      console.error(`ERROR ProjectTech.updateTechById() id=${id}`, error.message);
      if (err.message.startsWith("Forbidden")) {
        return res.status(403).json({ message: err.message });
      } else if (err.message.startsWith("Not Found")) {
        return res.status(404).json({ message: err.message });
      }
      res.status(500).json({ error });
    });
});

router.get("/activity-log/:id", logUserActivity, (req, res) => {
  const { id } = req.params;
  let userRole = req?.user ? req.user?.roles : null;
  let userId = req?.user ? req.user?._id : null;
  Project.getActivity(id, userRole, userId)
    .then((wips) => res.json(wips))
    .catch((err) => console.error(`ERROR  Project.getActivity() id=${id}`, err.message));
});

module.exports = router;
