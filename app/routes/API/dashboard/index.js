const express = require("express");
const router = express.Router();
const logUserActivity = require("../../../libs/LogUserActivity");
const Dashboard = require("../../../controllers/Dashboard");
const { translateDBErrorMessage } = require("../../../controllers/DataHelper");
const { PermissionAuth } = require("../../../libs/PermissonAuth");

router.get(
  "/project",
  logUserActivity,
  PermissionAuth({
    roles: [
      "sale",
      "presale",
      "engineer",
      "cabling",
      "presale-leader",
      "engineer-leader",
      "cabling-leader",
      "data-center-leader",
    ],
  }),
  (req, res) => {
    let isSale = req?.user?.roles.includes("sale");
    let userId = isSale ? req.user?._id : null;
    let userRoles = req.user ? req.user?.roles : null;

    const fields = req.query?.fields ? JSON.parse(req.query?.fields) : {};
    Dashboard.getProjectSummary({ fields }, userId, userRoles)
      .then((workload) => res.json(workload))
      .catch((err) => {
        console.error(`ERROR Dashboard.getProjectSummary()`, err.message);
        res.status(500).json(null);
      });
  }
);

router.get(
  "/wips",
  logUserActivity,
  PermissionAuth({
    roles: [
      "sale",
      "presale",
      "engineer",
      "cabling",
      "presale-leader",
      "engineer-leader",
      "cabling-leader",
      "data-center-leader",
    ],
  }),
  (req, res) => {
    let userId = req?.user ? req.user?._id : null;
    let userRoles = req?.user ? req.user?.roles : null;
    Dashboard.getWIPSummary(userId, userRoles)
      .then((customers) => res.json(customers))
      .catch((err) => {
        console.error(`ERROR Dashboard.getWIPSummary()`, err.message);
        res.status(500).json(null);
      });
  }
);

router.get(
  "/workload",
  logUserActivity,
  PermissionAuth({
    roles: [
      "presale-leader",
      "engineer-leader",
      "cabling-leader",
      "data-center-leader",
      "presale",
      "engineer",
      "cabling",
      "data-center",
    ],
  }),
  (req, res) => {
    let userId = req.user ? req.user?._id : null;
    let userRoles = req.user ? req.user?.roles : null;

    const fields = req.query?.fields ? JSON.parse(req.query?.fields) : {};
    Dashboard.getWorkload(fields, userId, userRoles)
      .then((workload) => res.json(workload))
      .catch((err) => {
        console.error(`ERROR Dashboard.getWorkload()`, err.message);
        res.status(500).json(null);
      });
  }
);

module.exports = router;
