const express = require("express");
const router = express.Router();
const debug = require("debug")("dcsapp:api:employees");

const User = require("../../../controllers/User");
const { translateDBErrorMessage } = require("../../../controllers/DataHelper");

router.get("/", (req, res) => {
  const fields = req.query?.fields ? JSON.parse(req.query?.fields) : {};

  User.list(fields)
    .then((employees) => {
      res.json(employees);
    })
    .catch((err) => {
      console.error(`ERROR Employee.list()`, err.message);
      res.status(500).json(null);
    });
});

router.get("/:id", (req, res) => {
  const { id } = req.params;
  User.getById(id)
    .then((employee) => res.json(employee))
    .catch((err) => {
      console.error(`ERROR Employee.getById() id=${id}`, err.message);
      res.status(500).json(null);
    });
});

// router.post("/", (req, res) => {
//   const { name } = req.body;
//   let actionBy = req?.user ? req.user?.username : null;
//   Employee.add({ name, actionBy })
//     .then((employee) => {
//       if (!employee) throw new Error("empty response");
//       res.json(employee);
//     })
//     .catch((err) => {
//       const errorMsg = translateDBErrorMessage(err);
//       console.error(`ERROR Employee.add()`, errorMsg);
//       res.status(500).json({ error: errorMsg });
//     });
// });

// router.patch("/:id", (req, res) => {
//   const { id } = req.params;
//   res.json({ id });
// });

module.exports = router;
