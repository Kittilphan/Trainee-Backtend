const path = require("path");

require("dotenv").config({
  path: path.join(__dirname, "./.env"),
});

const DBConnector = require("./app/libs/DBConnector");
DBConnector({
  autoIndex: true,
  useUnifiedTopology: true,
  useNewUrlParser: true,
  connectTimeoutMS: 10000,
  socketTimeoutMS: 30000,
  // user: process.env.MONGO_AUTH_USER,
  // pass: process.env.MONGO_AUTH_PASS,
  // authSource: process.env.MONGO_AUTH_DB,
});

const app = require("./app");

// HTTP Server
const http = require("http");
const server = http.createServer(app);

const PORT = process.env.PORT || 8080;
server.listen(PORT, () => {
  console.log(`Listening on ` + PORT);
});

process.on("uncaughtException", (err) => {
  console.error("ERROR uncaughtException", err);
  throw err;
});
