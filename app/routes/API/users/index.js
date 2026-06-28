const express = require("express");
const router = express.Router();

const debug = require("debug")("dcsapp:api:user");

const User = require("../../../controllers/User");
const { mwTokenVerify } = require("../../../libs/JWTAuth");

router.get("/", async (req, res) => {
  debug("list()");
  try {
    const users = await User.list();
    res.json(users);
  } catch (error) {
    res.status(500).json(error);
  }
});

router.post("/signup", async (req, res) => {
  debug(`signup()`);
  try {
    console.log(req.body);
    const { username, password } = req.body;

    const user = await User.create({ payload: req.body });
    debug("signup() user created", user?._id);
    if (!user) throw new Error(`cannot create new user username=${username}`);
    res.json(user);
  } catch (error) {
    debug("ERROR signup() user failed", error);
    res.status(500).json(error);
  }
});

router.get("/me", mwTokenVerify, (req, res) => {
  res.json(req.user);
});

module.exports = router;
