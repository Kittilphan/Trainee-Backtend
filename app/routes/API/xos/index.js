const express = require("express");
const router = express.Router();
const upload = require("../../../libs/FileMulter");

const { PermissionAuth } = require("../../../libs/PermissonAuth");
const XO = require("../../../controllers/XO");
const { translateDBErrorMessage } = require("../../../controllers/DataHelper");

const handleError = (res, message, err) => {
  console.error(message, err.message);
  res.status(500).json(null);
};

router.get("/", (req, res) => {
  let actionBy = req?.user ? req.user?.username : null;
  const fields = req.query?.fields ? JSON.parse(req.query?.fields) : {};
  XO.list({ ...fields, actionBy })
    .then((xos) => res.json(xos))
    .catch((err) => handleError(res, "ERROR XO.list()", translateDBErrorMessage(err)));
});

router.get("/:id", (req, res) => {
  const { id } = req.params;
  XO.getById(id)
    .then((xo) => res.json(xo))
    .catch((err) => {
      console.error(`ERROR XO.getById() id=${id}`, err.message);
      if (err.message.startsWith("Not Found")) {
        return res.status(404).json({ message: err.message });
      }
      res.status(500).json({ message: "Internal Server Error" });
    });
});

router.get("/items/:id", (req, res) => {
  const { id } = req.params;
  XO.getItemById(id)
    .then((items) => res.json(items))
    .catch((err) => {
      console.error(`ERROR XO.getItemById() id=${id}`, err.message);
      if (err.message.startsWith("Not Found")) {
        return res.status(404).json({ message: err.message });
      }
      res.status(500).json({ message: "Internal Server Error" });
    });
});

router.get("/validate/:xoNumber", (req, res) => {
  const { xoNumber } = req.params;
  const sale = req.query?.sale ? JSON.parse(req.query?.sale) : null;

  XO.validate(xoNumber, sale)
    .then((xo) => res.json(xo))
    .catch((err) => {
      console.error(`ERROR XO.validate() xoNumber=${xoNumber}`, err.message);
      if (err.message.startsWith("Not Found")) {
        return res.status(404).json({ message: err.message });
      }
      if (err.message.startsWith("Bad Request")) {
        return res.status(400).json({ message: err.message });
      }
      res.status(500).json({ message: "Internal Server Error" });
    });
});

router.post("/createAndUpdate", PermissionAuth({ roles: ["sale"] }), (req, res) => {
  let actionBy = req?.user ? req.user?.username : null;
  const payload = req.body;
  let userId = req?.user ? req.user?._id : null;
  let userRole = req?.user ? req.user?.roles : null;
  XO.createAndUpdate(payload, actionBy, userRole, userId)
    .then((createdXO) => res.status(201).json(createdXO))
    .catch((err) => handleError(res, "ERROR XO.createAndUpdate()", translateDBErrorMessage(err)));
});

router.patch("/update/:id", PermissionAuth({ roles: ["admin", "delivery-admin"] }), (req, res) => {
  const { id } = req.params;
  const payload = req.body;
  let actionBy = req?.user ? req.user?.username : null;
  XO.updateById(id, payload, actionBy)
    .then((updatedXO) => res.json(updatedXO))
    .catch((err) => handleError(res, `ERROR XO.updateById() id=${id}`, translateDBErrorMessage(err)));
});

module.exports = router;
