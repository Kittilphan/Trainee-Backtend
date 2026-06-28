const ActivityLog = require("../../models/ActivityLog");

const logUserActivity = async (req, res, next) => {
  if (["POST", "PATCH", "DELETE"].includes(req.method)) {
    const username = req.user ? req.user?.username : null;
    const roles = req.user ? req.user?.roles : null;
    const { method: info, originalUrl: endpoint, body } = req;

    let metaData = { ...body };

    if (req.files) {
      // Initialize an object to store all file original names
      const allFiles = {};

      // Iterate through each key in req.files
      for (const field in req.files) {
        if (Array.isArray(req.files[field])) {
          // Extract original filenames for each file in the array
          allFiles[field] = req.files[field].map((file) => file.originalname);
        }
      }

      // Add all file names to the metadata
      metaData = { ...metaData, ...allFiles };
    }

    try {
      await ActivityLog.create({
        username,
        roles,
        endpoint,
        info,
        metaData,
      });
    } catch (err) {
      console.error("Error logging user activity:", err);
    }
  }

  next();
};

module.exports = logUserActivity;
