exports.payloadVerify = (payload) => {
  if (!payload) {
    throw new Error("invalid input");
  }
  if (Object.keys(payload).length === 0 && payload.constructor === Object) {
    throw new Error("invalid input");
  }
};

exports.translateDBErrorMessage = (err) => {
  console.log("translateDBErrorMessage() err: ", err);
  if (err?.code === 11000) {
    const key = Object.keys(err.keyValue)[0];
    const value = err.keyValue[key];
    return `E${err.code} duplicate key error \n ${key} ${value} is Already Exist`;
  }
  return `${err.message}`;
};
