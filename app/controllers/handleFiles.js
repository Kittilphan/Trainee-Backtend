const Picture = require("../models/Picture");
const File = require("../models/File");
const XO = require("../models/XO");
const { default: mongoose } = require("mongoose");

const handleFileChange = async (files, project, filename, deletedFileID = [], actionBy, wip) => {
  const model = wip ? wip : project;

  let fileSave = [];

  if (files) fileSave = await classifyAndSaveFiles(files, project?._id || project, wip?._id || wip, actionBy);

  if (deletedFileID.length > 0) {
    model[filename] = model[filename].filter(
      // Filter deleted file
      (item) => !deletedFileID.includes(item.reference.toString())
    );
    await deleteFile({ fileIds: deletedFileID, filename, actionBy });
  }

  await model[filename]?.push(...fileSave);

  return model[filename];
};

const deleteFile = async ({ fileIds = [], filename, actionBy }) => {
  const objectIdList = fileIds.map((id) => new mongoose.Types.ObjectId(id));
  const pipeline = [
    {
      $match: {
        _id: { $in: objectIdList },
        isDeleted: 0,
      },
    },
    {
      $unionWith: {
        coll: "pictures",
        pipeline: [
          {
            $match: {
              _id: { $in: objectIdList },
              isDeleted: 0,
            },
          },
        ],
      },
    },
  ];
  const files = await File.aggregate(pipeline);

  // Check file owner
  for (const file of files) {
    if (file.uploadedBy !== actionBy) {
      throw new Error(
        `Forbidden: You are not authorized \n to delete "${file.originalName}" \n that Uploaded by ${file.uploadedBy}`
      );
    }
  }
  const fileResult = await File.updateMany(
    {
      _id: { $in: objectIdList },
      isDeleted: 0,
    },
    { $set: { isDeleted: 1 } }
  );

  const pictureResult = await Picture.updateMany(
    {
      _id: { $in: objectIdList },
      isDeleted: 0,
    },
    { $set: { isDeleted: 1 } }
  );

  if (filename === "filePO") {
    const xoResult = await XO.updateMany(
      {
        "filePO.reference": { $in: objectIdList },
      },
      { $set: { isDeleted: 1, filePO: null, projectId: null } }
    );
  }

  const modifiedCount = fileResult.modifiedCount + pictureResult.modifiedCount;

  return {
    success: true,
    modifiedCount: modifiedCount,
    message: `${modifiedCount} file(s) successfully marked as deleted.`,
  };
};

const classifyAndSaveFiles = async (files = [], projectId, wipId, actionBy) => {
  const { files: fileList, pictures: pictureList } = classifyFiles(files);

  const year = new Date().getFullYear();
  const month = (new Date().getMonth() + 1).toString().padStart(2, "0");
  const directory = `${year}_${month}`;

  const fileDocs = fileList.map((file) => ({
    fileName: file.filename,
    originalName: file.originalname,
    type: file.fieldname,
    locationDirectory: directory,
    projectId,
    wipId,
    remark: file.remark,
    uploadedBy: actionBy,
  }));

  const pictureDocs = pictureList.map((file) => ({
    fileName: file.filename,
    originalName: file.originalname,
    type: file.fieldname,
    locationDirectory: directory,
    projectId,
    wipId,
    remark: file.remark,
    uploadedBy: actionBy,
  }));

  try {
    const [savedFiles, savedPictures] = await Promise.all([File.insertMany(fileDocs), Picture.insertMany(pictureDocs)]);

    const validateAndFormat = (items, type) =>
      items.map((item) => {
        if (!item._id || !item._id.toString().match(/^[0-9a-fA-F]{24}$/)) {
          throw new Error(`Invalid ObjectId for ${type}: ${item.originalName}`);
        }
        return {
          reference: item._id.toString(),
          type,
          description: item.originalName,
        };
      });

    const savedFilesResult = validateAndFormat(savedFiles, "file");
    const savedPicturesResult = validateAndFormat(savedPictures, "picture");

    return [...savedFilesResult, ...savedPicturesResult];
  } catch (error) {
    console.error("Error saving files or pictures:", error.message);
    throw new Error("Failed to save files or pictures. Please check the input data.");
  }
};

const classifyFiles = (files) => {
  const classified = {
    files: [],
    pictures: [],
  };

  files.forEach((file) => {
    if (file.fieldname.endsWith("SurveyPicture")) {
      classified.pictures?.push(file);
    } else {
      classified.files?.push(file);
    }
  });

  return classified;
};

module.exports = {
  classifyAndSaveFiles,
  handleFileChange,
};
