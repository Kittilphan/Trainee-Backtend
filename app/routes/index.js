const express = require("express");
const router = express.Router();

// router.use((req, res, next) => {
//   next();
// });

const { mwTokenVerify } = require("../libs/JWTAuth");
const { PermissionAuth } = require("../libs/PermissonAuth");
const logUserActivity = require("../libs/LogUserActivity");

router.get("/", (req, res) => {
  res.send("api");
});

router.use(
  "/users",
  (req, res, next) => {
    if (req.method === "POST" && req.originalUrl === "/api/users/signup") return next();
    return mwTokenVerify(req, res, next);
  },
  require("./API/users")
);
router.use("/auth", require("./API/auth"));

router.use(mwTokenVerify);
router.use("/employees", logUserActivity, require("./API/employees"));
router.use("/customers", logUserActivity, require("./API/customers"));
router.use("/vendors", logUserActivity, PermissionAuth({ roles: ["sale"] }), require("./API/vendors"));
router.use("/xos", logUserActivity, require("./API/xos"));
router.use("/files", logUserActivity, require("./API/files"));
router.use("/projects", require("./API/projects"));
router.use("/wips", require("./API/wips"));
router.use("/delivery-request", require("./API/deliverRequest"));
router.use("/dashboard", require("./API/dashboard"));
router.use("/sold-history", PermissionAuth({ roles: ["sale"] }), require("./API/soldHistory"));

module.exports = router;
