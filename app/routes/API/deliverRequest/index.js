const express = require("express");
const router = express.Router();
const logUserActivity = require("../../../libs/LogUserActivity");
const DeliveryRequest = require("../../../controllers/DeliveryRequest");
const { translateDBErrorMessage } = require("../../../controllers/DataHelper");
const { PermissionAuth } = require("../../../libs/PermissonAuth");
const upload = require("../../../libs/FileMulter");

router.get("/", logUserActivity, (req, res) => {
  let isSale = req?.user?.roles.includes("sale");
  let username = isSale ? req.user?.username : null;

  const fields = req.query?.fields ? JSON.parse(req.query?.fields) : {};
  DeliveryRequest.list(fields, username)
    .then((customers) => res.json(customers))
    .catch((err) => {
      console.error(`ERROR DeliveryRequest.list()`, err.message);
      res.status(500).json(null);
    });
});

router.get("/:id", logUserActivity, (req, res) => {
  let isSale = req?.user?.roles.includes("sale");
  let username = isSale ? req.user?.username : null;

  const { id } = req.params;

  DeliveryRequest.getById(id, {}, username)
    .then((requests) => {
      if (requests === null) return res.status(404).json("Request not found");
      res.json(requests);
    })
    .catch((err) => {
      console.error(`ERROR DeliveryRequest.getById() id=${id}`, err.message);
      res.status(500).json(null);
    });
});

router.post(
  "/",
  upload.fields([{ name: "fileDelivertReq", maxCount: 10 }]),
  logUserActivity,
  PermissionAuth({
    roles: ["sale", "engineer-leader", "cabling-leader", "data-center-leader", "cabling", "data-center", "engineer"],
  }),
  (req, res) => {
    let isSale = req?.user?.roles.includes("sale");
    let actionBy = req?.user ? req.user?.username : null;
    let username = isSale ? req.user?.username : null;
    let userId = req?.user ? req.user?._id : null;
    let userRole = req?.user ? req.user?.roles : null;
    DeliveryRequest.add({ ...req.body, ...req.files, actionBy }, username, userId, userRole)
      .then((requests) => {
        if (!requests) throw new Error("empty response");
        res.json(requests);
      })
      .catch((err) => {
        const errorMsg = translateDBErrorMessage(err);
        console.error(`ERROR DeliveryRequest.add()`, errorMsg);
        if (err.message.startsWith("Forbidden")) {
          return res.status(403).json({ message: err.message });
        } else if (err.message.startsWith("Not Found")) {
          return res.status(404).json({ message: err.message });
        }
        res.status(500).json(errorMsg);
      });
  }
);

router.patch(
  "/update/:id",
  logUserActivity,
  PermissionAuth({ roles: ["sale", "admin", "delivery-admin"] }),
  (req, res) => {
    const { id } = req.params;
    const userRoles = req?.user?.roles;
    let isAdmin = ["admin", "delivery-admin"].some((item) => userRoles.includes(item));
    let actionBy = req?.user ? req.user?.username : null;
    const payload = req.body;
    DeliveryRequest.updateById(id, payload, isAdmin, actionBy)
      .then((updatedXO) => res.json(updatedXO))
      .catch((err) => {
        const errorMsg = translateDBErrorMessage(err);
        console.error(`ERROR DeliveryRequest.add()`, errorMsg);
        if (err.message.startsWith("Forbidden")) {
          return res.status(403).json(err.message);
        } else if (err.message.startsWith("Not Found")) {
          return res.status(404).json(err.message);
        }
        res.status(500).json(errorMsg);
      });
  }
);

module.exports = router;
