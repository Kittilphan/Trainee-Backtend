const express = require("express");
const router = express.Router();

const Customer = require("../../../controllers/Customer");
const { translateDBErrorMessage } = require("../../../controllers/DataHelper");
const { PermissionAuth } = require("../../../libs/PermissonAuth");

router.get("/", PermissionAuth({ roles: ["sale"] }), (req, res) => {
  let username = req.user?.username;
  const fields = req.query?.fields ? JSON.parse(req.query?.fields) : {};
  Customer.list(fields, username)
    .then((customers) => res.json(customers))
    .catch((err) => {
      console.error(`ERROR Customer.list()`, err.message);
      res.status(500).json(null);
    });
});

router.get("/:id", PermissionAuth({ roles: ["sale"] }), (req, res) => {
  const { id } = req.params;
  let username = req.user?.username;
  const fields = req.query?.fields ? JSON.parse(req.query?.fields) : {};

  Customer.getById(id, fields, username)
    .then((customer) => res.json(customer))
    .catch((err) => {
      console.error(`ERROR Customer.getById() id=${id}`, err.message);
      res.status(500).json(null);
    });
});

router.get("/locations/:id", (req, res) => {
  const { id } = req.params;
  let username = req.user?.username;
  const fields = req.query?.fields ? JSON.parse(req.query?.fields) : {};

  Customer.getLocationsById(id, fields, username)
    .then((customer) => res.json(customer))
    .catch((err) => {
      console.error(`ERROR Customer.getLocationsById() id=${id}`, err.message);
      res.status(500).json(null);
    });
});

router.post("/", PermissionAuth({ roles: ["sale"] }), (req, res) => {
  const { name } = req.body;
  let actionBy = req?.user ? req.user?.username : null;
  Customer.add({ name, actionBy })
    .then((customer) => {
      if (!customer) throw new Error("empty response");
      res.json(customer);
    })
    .catch((err) => {
      const errorMsg = translateDBErrorMessage(err);
      console.error(`ERROR Customer.add()`, errorMsg);
      res.status(500).json({ error: errorMsg });
    });
});

router.patch("/:id", PermissionAuth({ roles: ["sale"] }), (req, res) => {
  const { id } = req.params;
  let actionBy = req?.user ? req.user?.username : null;
  const payload = req.body;
  Customer.updateById(id, { ...payload, actionBy })
    .then((customer) => {
      if (!customer) throw new Error("empty response");
      res.json(customer);
    })
    .catch((err) => {
      const error = translateDBErrorMessage(err);
      console.error(`ERROR Customer.updateById() id=${id}`, error.message);
      res.status(500).json({ error });
    });
});

module.exports = router;
