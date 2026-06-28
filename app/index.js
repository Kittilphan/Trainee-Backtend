// const path = require("path");
const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const cookieParser = require("cookie-parser");
const bodyParser = require("body-parser");
const cron = require("node-cron");

const { notificationPO } = require("../app/controllers/AlwayOn/NotificationPO");

const app = express();

const corsOptions = {
  origin: "http://localhost:5173",
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: true,
};

app.use(cors(corsOptions));

morgan.token("dateLocal", (req, res) => new Date().toISOString());
const loggerFormat = `[:dateLocal] addr=:remote-addr user=:remote-user :method :url :status :res[content-length] - :response-time ms`;
app.use(
  morgan(loggerFormat, {
    skip: (req, res) => {
      if (req.originalUrl.indexOf("/library") === 0) return true;
      if (req.originalUrl.indexOf("/public") === 0) return true;
      return res.statusCode < 400;
    },
  })
);

app.use(cookieParser(process.env.COOKIE_SECRET));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.use("/api", require("./routes"));
app.get("/", (req, res) => {
  res.redirect("/api");
});

// Schedule the task to run every Monday at 9:00 AM
// cron.schedule("0 9 * * 1", () => {
//   notificationPO();
// });

// custom 404
app.use((req, res, next) => {
  res.status(404).send("sorry, nothing here");
});

// custom error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).send("oops! something broke");
});

module.exports = app;
