const jwt = require("jsonwebtoken");
const fs = require("fs");
const path = require("path");
const debug = require("debug")("dcsapp:lib:JWTAuth");

const privateKey = fs.readFileSync(path.join(__dirname, "../../../ssl/private.key"));
const publicKey = fs.readFileSync(path.join(__dirname, "../../../ssl/public.key"));

const extractToken = (req) => {
  let token =
    req.cookies["signdoc-token"] ||
    req.signedCookies["signdoc-token"] ||
    req.headers["x-token"] ||
    req.headers["x-access-token"] ||
    req.cookies["jwt"] ||
    req.signedCookies["jwt"] ||
    req.cookies["token"] ||
    req.signedCookies["token"] ||
    req.headers["authorization"];
  return token;
};

const responseError = (res, code) => {
  let message = "Unknown error";
  switch (code) {
    case 401: {
      message = "Unauthorized";
      break;
    }
    case 403: {
      message = "Forbidden";
      break;
    }
    case 500: {
      message = "Server error";
      break;
    }
  }
  return res.status(code || 500).json({
    message,
  });
};

exports.mwTokenPreload = (req, res, next) => {
  const token = extractToken(req);
  if (
    !token ||
    token.toString().toLowerCase() === "null" ||
    token.toString().toLowerCase() === "undefined" ||
    token.toString().length <= 0
  ) {
    return next();
  }
  try {
    jwt.verify(token, publicKey, { algorithm: "RS256" }, (err, user) => {
      if (err) {
        return next();
      }
      const { username, roles, team, dtLastLoggedon } = user;
      const userData = { username, roles, team, dtLastLoggedon };
      req.user = userData;
      res.locals.user = userData;
      next();
    });
  } catch (error) {
    // debug('WARN mwTokenPreload()', error.message);
    return next();
  }
};

exports.mwTokenVerify = (req, res, next) => {
  const token = extractToken(req);
  if (
    !token ||
    token.toString().toLowerCase() === "null" ||
    token.toString().toLowerCase() === "undefined" ||
    token.toString().length <= 0
  ) {
    return responseError(res, 401);
  }
  try {
    jwt.verify(token, publicKey, { algorithm: "RS256" }, (err, user) => {
      if (err) {
        console.log("err: ", err);
        return responseError(res, 401);
      }
      const { _id, username, roles, dtLastLoggedon } = user;
      const userData = { _id, username, roles, dtLastLoggedon };
      req.user = userData;
      res.locals.user = userData;
      return next();
    });
  } catch (error) {
    debug(`ERROR JWT verify: %o`, error);
    console.error(`ERROR JWT verify`, error.message);
    return responseError(res, 500);
  }
};

// RS256 = rsa 2048 bit
exports.tokenGenerate = (payload) => {
  return jwt.sign(payload, privateKey, {
    algorithm: "RS256",
    expiresIn: "24h",
  });
};
