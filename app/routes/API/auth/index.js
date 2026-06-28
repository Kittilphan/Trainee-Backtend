const express = require("express");
const router = express.Router();
const debug = require("debug")("dcsapp:api:auth");

const UserController = require("../../../controllers/User");
const UserAD = require("../../../controllers/User/AD");
const { v4: uuidv4 } = require("uuid");
const { tokenGenerate, mwTokenVerify } = require("../../../libs/JWTAuth");

router.post("/login", async (req, res) => {
  const { redirect } = req.query;
  const { username, password } = req.body;

  if (!username || !password)
    return res.status(400).json({
      error: "Username and Password is Required",
    });

  debug("UserAD.verify() username: ", username);
  // UserAD.verify({ username, password })
  UserController.verify({ username, password })
    .then((result) => {
      const { _id, username, roles } = result;
      const payload = {
        _id,
        username,
        roles,
        dtLastLoggedon: new Date().getTime(),
      };

      const token = tokenGenerate(payload);
      const refreshToken = uuidv4();
      res.cookie("refresh", refreshToken, {
        // signed: true,
        secure: true,
        sameSite: "lax",
        maxAge: 86400000,
        httpOnly: true,
      });
      res.cookie("token", token, {
        // signed: true,
        secure: true,
        sameSite: "lax",
        maxAge: 86400000,
        httpOnly: true,
      });
      if (redirect) return res.redirect(redirect);
      res.json({
        success: true,
        refreshToken,
        token,
      });
    })
    .catch((err) => {
      res.status(500).json({
        error: err.message,
      });
    });
});

router.get("/logout", (req, res) => {
  const { redirect } = req.query;
  res.clearCookie("refresh");
  res.clearCookie("token");
  if (redirect) return res.redirect(redirect);
  return res.json({
    success: true,
  });
});

router.get("/me", mwTokenVerify, (req, res) => {
  res.json(req.user);
});

module.exports = router;
