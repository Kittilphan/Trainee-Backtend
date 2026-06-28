const express = require("express");
const router = express.Router();
const upload = require("../../../libs/FileMulter");

const Vendor = require("../../../controllers/Vendor");
const { translateDBErrorMessage } = require("../../../controllers/DataHelper");

router.get("/", (req, res) => {
  const fields = req.query?.fields ? JSON.parse(req.query?.fields) : {};
  Vendor.list(fields)
    .then((Vendors) => res.json(Vendors))
    .catch((err) => {
      console.error(`ERROR Vendor.list()`, err.message);
      res.status(500).json(null);
    });
});

router.get("/:id", (req, res) => {
  const { id } = req.params;
  Vendor.getById(id)
    .then((Vendor) => res.json(Vendor))
    .catch((err) => {
      console.error(`ERROR Vendor.getById() id=${id}`, err.message);
      res.status(500).json(null);
    });
});

router.post("/", (req, res) => {
  let actionBy = req?.user ? req.user?.username : null;
  // Include uploaded files' information in the payload
  const payload = { ...req.body, actionBy };

  Vendor.add(payload)
    .then((Vendor) => {
      if (!Vendor) throw new Error("empty response");
      res.json(Vendor);
    })
    .catch((err) => {
      const error = translateDBErrorMessage(err);
      console.error(`ERROR Vendor.add()`, error.message);
      res.status(500).json({ error });
    });
});

router.patch("/:id", (req, res) => {
  const { id } = req.params;
  let actionBy = req?.user ? req.user?.username : null;
  const payload = req.body;
  Vendor.updateById(id, { ...payload, actionBy })
    .then((VendorInit) => {
      if (!VendorInit) throw new Error("empty response");
      res.json(VendorInit);
    })
    .catch((err) => {
      const error = translateDBErrorMessage(err);
      console.error(`ERROR VendorInitial.updateInitialById() id=${id}`, error.message);
      res.status(500).json({ error });
    });
});

module.exports = router;
