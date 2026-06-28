const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { v4: uuidv4 } = require("uuid");

const allowedFileTypes = {
  "image/jpeg": [".jpg", ".jpeg", ".jfif"],
  "image/png": [".png"],
  "image/svg+xml": [".svg"],
  "application/pdf": [".pdf"],
  "text/plain": [".txt"],
  "application/vnd.ms-excel": [".xls"],
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
  "application/msword": [".doc"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
  "application/vnd.ms-powerpoint": [".ppt"],
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": [".pptx"],
  "application/vnd.visio": [".vsd"],
  "application/vnd.ms-outlook": [".msg"],
  "application/octet-stream": [".msg"],
};

// Function to create the directory if it doesn't exist
const createDirectory = (directory) => {
  if (!fs.existsSync(directory)) {
    fs.mkdirSync(directory, { recursive: true });
  }
};

const formatDate = () => {
  const date = new Date();
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();

  return `${day}${month}${year}`;
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const year = new Date().getFullYear();
    const month = new Date().getMonth() + 1;

    // Create directory if it doesn't exist
    let folder = "";
    if (file.fieldname.endsWith("SurveyPicture"))
      folder = `${process.env.UPLOAD_BASEDIR || "./uploads"}/pictures/${year}_${month.toString().padStart(2, "0")}`;
    else folder = `${process.env.UPLOAD_BASEDIR || "./uploads"}/files/${year}_${month.toString().padStart(2, "0")}`;
    createDirectory(folder);

    cb(null, folder);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const formattedDate = formatDate();
    const uniqueId = uuidv4();
    // cb(null, `${file.fieldname}-${req.user?.username}-${formattedDate}` + ext);
    cb(null, `${file.fieldname}-${req.user?.username}-${formattedDate}${uniqueId}` + ext);
  },
});

// Function to check if the file type is allowed
const fileFilter = (req, file, cb) => {
  file.originalname = Buffer.from(file.originalname, "latin1").toString("utf8");

  const mimeType = file.mimetype;
  const ext = path.extname(file.originalname).toLowerCase();
  const allowedExtensions = allowedFileTypes[mimeType] || [];
  if (allowedExtensions.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error("Invalid file type"));
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
});

module.exports = upload;
