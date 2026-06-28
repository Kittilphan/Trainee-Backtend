const User = require("../../models/User");
const AD = require("./AD");
const debug = require("debug")("dcsapp:controller:user");
const { processFilters } = require("../ProcessFilters");

exports.create = ({ payload }) => {
  debug("create() username", payload);
  const user = new User(payload);
  return user.save();
};

exports.list = async (props = {}) => {
  const defaultFields = {
    _id: 1,
    displayName: 1,
    username: 1,
    nickname: 1,
    createdAt: 1,
    updatedAt: 1,
    roles: 1,
  };

  const { fields, page, limit = 12, filter = [] } = props;
  const skip = page ? (page - 1) * limit : 0;
  let queryObject = processFilters(filter);

  const query = User.find(queryObject, fields || defaultFields);

  if (page) {
    query.skip(skip).limit(limit);
  }

  try {
    const users = await query;

    return users;
  } catch (error) {
    throw error;
  }
};

exports.verify = async ({ username, password }) => {
  debug(`verify() username=${username}`);
  return new Promise((resolve, reject) => {
    User.findOne({
      username,
      // active: 1,
    })
      .exec()
      .then((user) => {
        debug(`verify() username=${user?.displayName} found user:`, user);
        user
          .isValidPassword(password)
          .then((result) => {
            if (result === true) {
              debug(`verify() username=${username} isValidPassword=${result}`);
              return resolve({
                _id: user._id,
                username: user.username,
                roles: user.roles,
              });
            }
            throw new Error("verify user failed");
          })
          .catch((err) => {
            reject(err);
          });
      })
      .catch((error) => {
        debug("ERROR verify() username", username, error);
        reject(error);
      });
  });
};
