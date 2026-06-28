const express = require("express");
const router = express.Router();
const SoldHistory = require("../../../controllers/SoldHistory");

router.get("/", (req, res) => {
  const fields = req.query?.fields ? JSON.parse(req.query?.fields) : {};
  let userId = req?.user ? req.user?._id : null;

  SoldHistory.list(fields, userId)
    .then((projects) => res.json(projects))
    .catch((err) => {
      if (err.message.startsWith("Forbidden")) {
        console.error(`ERROR SoldHistory.list() id=${userId}`, err.message);
        return res.status(403).json({ message: err.message });
      } else if (err.message.startsWith("Not Found")) {
        console.error(`ERROR SoldHistory.list() id=${userId}`, err.message);
        return res.status(404).json({ message: err.message });
      }
      console.error(`ERROR SoldHistory.list()`, err.message);
      res.status(500).json(null);
    });
});

module.exports = router;
