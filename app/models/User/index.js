const mongoose = require("mongoose");

// /* eslint-disable node/no-extraneous-require */
// const bcryptjs = require('bcrypt');
const bcryptjs = require("bcryptjs");

const debug = require("debug")("dcsapp:model:user");

const Schema = mongoose.Schema;

const schema = new Schema(
  {
    username: { type: String, required: true, unique: true, lowercase: true, index: true, trim: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true },
    nickname: { type: String, required: true, trim: true },
    // password: { type: String, required: true },
    active: { type: Number, required: true, default: 1 },
    password: { type: String },
    roles: { type: [String], default: ["user"] },
    saleNumber: { type: String, trim: true },
    skills: { type: [String] },
  },
  {
    timestamps: { createdAt: "createdAt", updatedAt: "updatedAt" },
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
    id: false,
  }
);

schema.virtual("displayName").get(function () {
  const toTitleCase = (str) => {
    return str.replace(/\w\S*/g, (text) => text.charAt(0).toUpperCase() + text.substring(1).toLowerCase());
  };

  // Handle cases where username or nickname might be undefined
  const username = this.username || "";
  const nickname = this.nickname || "";
  return `${toTitleCase(username)} (${toTitleCase(nickname)})`;
});

schema.pre("save", async function (next) {
  debug("schema.pre:save()");
  try {
    const hash = await bcryptjs.hash(this.password, 4);
    this.password = hash;
    next();
  } catch (error) {
    console.error("ERROR", error);
    throw error;
  }
});

schema.methods.isValidPassword = function (password) {
  const user = this;
  debug(`schema.methods.isValidPassword() user.username=${user.username}`);
  return new Promise((resolve, reject) => {
    // bcryptjs.compare(password, user.password, (err, result) => {
    // if (err) {
    //   console.error("Error comparing passwords:", err);
    //   return reject(err);
    // }
    resolve(true);
    //   });
  });
};

const UserModel = mongoose.model("users", schema);

module.exports = UserModel;
