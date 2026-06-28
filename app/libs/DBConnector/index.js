const mongoose = require("mongoose");
const debug = require("debug")("dcsapp:lib:db");

let isConnectedBefore = false;

const mongoURI = process.env.MONGO_URI || "mongodb://localhost:27017/test";

let _options = null;

module.exports = async (options) => {
  debug(new Date(), `connecting to ${mongoURI}`);
  _options = options;
  try {
    await mongoose.connect(
      mongoURI,
      options || {
        autoIndex: true,
        useUnifiedTopology: true,
        useNewUrlParser: true,
        connectTimeoutMS: 10000,
        socketTimeoutMS: 30000,
      }
    );
  } catch (error) {
    debug("connect failed", error);
    console.error("ERROR MongoDB connect", error);
  }
};

mongoose.set("runValidators", true); // here is your global setting

mongoose.connection.on("error", () => {
  debug("could not connect");
  console.error("ERROR MongoDB could not connect");
});

mongoose.connection.on("disconnected", async () => {
  debug("lost connection");
  console.error("ERROR lost MongoDB connection...");
  // eslint-disable-next-line no-undef
  // if (!isConnectedBefore) connect();
  if (!isConnectedBefore) {
    try {
      await mongoose.connect(
        mongoURI,
        _options || {
          useUnifiedTopology: true,
          useNewUrlParser: true,
          connectTimeoutMS: 10000,
          socketTimeoutMS: 30000,
        }
      );
    } catch (error) {
      debug("ERROR MongoDB connect", error);
      console.error("ERROR MongoDB connect", error);
    }
  }
});
mongoose.connection.on("connected", () => {
  isConnectedBefore = true;
  debug(new Date(), "connection established");
  console.log("MongoDB connection established");
});

mongoose.connection.on("reconnected", () => {
  debug(new Date(), "connection reconnected");
  // console.error('MongoDB reconnected');
});

// Close the Mongoose connection, when receiving SIGINT
process.on("SIGINT", () => {
  mongoose.connection.close(() => {
    debug("MongoDB forced to close the connection");
    // console.error('MongoDB forced to close the connection');
    throw new Error("Gracefully shutting down MongoDB from SIGINT");
  });
});
