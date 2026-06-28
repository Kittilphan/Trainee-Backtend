const AuthLDAP = require("../../libs/AuthLDAP");
const User = require("../../models/User");

const debug = require("debug")("dcsapp:controller:user:ad");

// const UserJSON = require('../../../users.json');

const getUserInformation = async ({ username }) => {
  const user = await User.findOne({ username, roles: "user", active: 1 }).exec();
  if (user !== undefined && user !== null) {
    debug(`getUserInformation() username=${username} found user:`, user);
    return user;
  } else {
    throw new Error("User not Found");
  }
};

function getUserPrivileges({ username }) {
  const found = getUserInformation({ username });
  return Promise.resolve(found);
}

exports.verify = async ({ username, password }) => {
  /* start AD username/password auth */
  try {
    const result = await AuthLDAP({
      username,
      userPassword: password,
    });
    if (!result) throw new Error("unexpected and/or invalid return user data");
    const { dn, userPrincipalName } = result;
    debug(`verify() username=${username} found dn=${dn},userPrincipalName=${userPrincipalName}`);
  } catch (error) {
    return Promise.reject(error);
  }
  /* end AD username/password auth */
  try {
    const { _id, roles } = await getUserPrivileges({ username });
    debug(`getUserPrivileges() username=${username} found roles=${roles}`);
    return Promise.resolve({
      _id,
      username,
      roles: roles || ["user"],
    });
  } catch (error) {
    console.error("ERROR", error);
    return Promise.reject(error);
  }
};
