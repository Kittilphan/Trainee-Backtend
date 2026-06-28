const express = require("express");
const path = require("path");
const router = express.Router();

const File = require("../../../controllers/File");

router.get("/project/:id", (req, res) => {
  let isSale = req?.user?.roles.includes("sale");
  let userId = isSale ? req.user?._id : null;

  const fields = req.query?.fields ? JSON.parse(req.query?.fields) : {};

  const { id } = req.params;
  File.getByProjectId(id, fields, userId)
    .then((projects) => res.json(projects))
    .catch((err) => {
      console.error(`ERROR File.getByProjectId() id=${id}`, err.message);
      if (err.message.startsWith("Forbidden")) {
        return res.status(403).json({ message: err.message });
      } else if (err.message.startsWith("Not Found")) {
        return res.status(404).json({ message: err.message });
      }
      res.status(500).json(null);
    });
});

router.get("/wip/:id", (req, res) => {
  const fields = req.query?.fields ? JSON.parse(req.query?.fields) : {};

  const { id } = req.params;
  File.getFileByWIPId(id, fields)
    .then((projects) => res.json(projects))
    .catch((err) => {
      if (err.message.startsWith("Forbidden")) {
        console.error(`ERROR File.getFileByWIPId() id=${id}`, err.message);
        return res.status(403).json({ message: err.message });
      } else if (err.message.startsWith("Not Found")) {
        console.error(`ERROR File.getFileByWIPId() id=${id}`, err.message);
        return res.status(404).json({ message: err.message });
      }
      console.error(`ERROR File.getFileByWIPId()`, err.message);
      res.status(500).json(null);
    });
});

router.get("/:type/:id/:fileName", (req, res) => {
  let isSale = req?.user?.roles.includes("sale");
  let username = isSale ? req.user?.username : null;

  const fields = { fields: { locationNode: 1, locationDirectory: 1, fileName: 1, originalName: 1 } };

  const { id, type } = req.params;
  File.getById(id, type, fields, username)
    .then((file) => {
      /*
      const filepath = path.join(
        __dirname,
        "../../../../",
        ${process.env.UPLOAD_BASEDIR || "./uploads"},
        type === "file" ? "files" : "pictures",
        file.locationDirectory,
        file.fileName
      );*/
      let filepath;
      if (process.env.UPLOAD_BASEDIR) {
        filepath = path.join(
          process.env.UPLOAD_BASEDIR,
          type === "file" ? "files" : "pictures",
          file.locationDirectory,
          file.fileName
        );
      } else {
        filepath = path.join(
          __dirname,
          "../../../../",
          "uploads",
          type === "file" ? "files" : "pictures",
          file.locationDirectory,
          file.fileName
        );
      }
      // Set Content-Disposition to inline to display in the browser
      res.setHeader("Content-Disposition", `inline; filename="${encodeURIComponent(file.originalName)}"`);

      res.sendFile(filepath, (err) => {
        if (err) {
          console.error("ERROR", err);
          res.status(500).send("Error sending file");
        }
      });
    })
    .catch((err) => {
      console.error(`ERROR File.getById() id=${id}`, err.message);
      if (err.message.startsWith("Forbidden")) {
        return res.status(403).json({ message: err.message });
      } else if (err.message.startsWith("Not Found")) {
        return res.status(404).json({ message: err.message });
      }
      res.status(404).send("File not found");
    });
});

router.get("/:type/:id/download", (req, res) => {
  let isSale = req?.user?.roles.includes("sale");
  let username = isSale ? req.user?.username : null;

  const fields = { fields: { locationNode: 1, locationDirectory: 1, fileName: 1 } };

  const { id, type } = req.params;
  File.getById(id, type, fields, username)
    .then((file) => {
      let filepath = "";
      if (type === "shipment" && process.env.UPLOAD_SHIPMENT_BASEDIR) {
        filepath = path.join(process.env.UPLOAD_SHIPMENT_BASEDIR, file.locationDirectory, file.fileName);
      } else if (process.env.UPLOAD_BASEDIR) {
        filepath = path.join(
          process.env.UPLOAD_BASEDIR,
          type === "file" ? "files" : "pictures",
          file.locationDirectory,
          file.fileName
        );
      } else {
        filepath = path.join(
          __dirname,
          "../../../../",
          "uploads",
          type === "file" ? "files" : "pictures",
          file.locationDirectory,
          file.fileName
        );
      }
      res.download(filepath, (err) => {
        if (err) {
          console.error("ERROR", err);
          res.status(500).send("Error sending file");
        }
      });
    })
    .catch((err) => {
      console.error(`ERROR File.getById() id=${id}`, err.message);
      if (err.message.startsWith("Forbidden")) {
        return res.status(403).json({ message: err.message });
      } else if (err.message.startsWith("Not Found")) {
        return res.status(404).json({ message: err.message });
      }
      res.status(404).send("File not found");
    });
});

module.exports = router;
