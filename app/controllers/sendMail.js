const debug = require("debug")("dcsapp:controller:sendmail");
const MailSender = require("../libs/MailSender");
const Customer = require("../models/Customer");
const CustomerTemp = require("../models/CustomerTemp");
const User = require("../models/User");
const { defaultTemplate, deliveryTemplate } = require("../utils/mail/mailBody");
const mailTemplate = require("../utils/mail/mailTemplates");
const tier = require("../utils/mail/tier");

async function getUserQuery(source, tierKeys) {
  const query = { $or: [] };

  for (const key of tierKeys) {
    const tierInfo = tier[key];
    if (!tierInfo) continue;

    if (tierInfo.type === "field") {
      tierInfo.fields.forEach((field) => {
        if (source[field]) {
          const Ids = Array.isArray(source[field]) ? source[field] : [source[field]];
          Ids.forEach((id) => {
            query.$or.push({ _id: id });
          });
        }
      });
    } else if (tierInfo.type === "role" && key === "4") {
      const roleConditions = [];
      if (source?.typeEngineer?.length > 0) roleConditions.push(...(tierInfo.roles.infra || []));
      if (source?.typeCabling?.length > 0) roleConditions.push(...(tierInfo.roles.cabling || []));
      if (source?.typeDataCenter?.length > 0) roleConditions.push(...(tierInfo.roles.dataCenter || []));

      if (roleConditions.length > 0) {
        query.$or.push({
          roles: {
            $in: roleConditions,
          },
        });
      }
    } else if (tierInfo.type === "role") {
      query.$or.push({ roles: { $in: tierInfo.roles } });
    }
  }
  return await User.find(query, { email: 1, name: 1, _id: 0 }).exec();
}

function constructUrl(type, projectId, wipId, deliveryId) {
  const baseUrl = process.env.WEB_URI || "https://localhost/webui/";
  let url = "";

  switch (type) {
    case "project":
      url = `${baseUrl}/projects/${projectId}`;
      break;
    case "wip":
      url = `${baseUrl}/projects/${projectId}/wip/${wipId}`;
      break;
    case "delivery":
      url = `${baseUrl}/delivery-requests/${deliveryId}`;
      break;
    default:
      return "";
  }

  return `<a href="${url}" target="_blank">${url}</a>`;
}

exports.sendMail = async ({ event, to = [], cc = [], project, wip, delivery }) => {
  try {
    debug("Event :: ", event);
    let toEmails = [];
    let ccEmails = [];

    // Collect "To" recipients based on tiers
    if (project && ["1", "2", "3", "7"].some((tierKey) => to.includes(tierKey))) {
      const users = await getUserQuery(
        project,
        to.filter((tierKey) => ["1", "2", "3", "7"].includes(tierKey))
      );
      users.forEach((user) => toEmails.push(user));
    }

    if (wip && ["4", "5"].some((tierKey) => to.includes(tierKey))) {
      const users = await getUserQuery(
        wip,
        to.filter((tierKey) => ["4", "5"].includes(tierKey))
      );
      users.forEach((user) => toEmails.push(user));
    }

    // if (delivery && ["6"].some((tierKey) => to.includes(tierKey))) {
    //   const users = await getUserQuery(
    //     delivery,
    //     to.filter((tierKey) => ["6"].includes(tierKey))
    //   );
    //   users.forEach((user) => toEmails.push(user));
    // }
    if (delivery && ["6", "8"].some((tierKey) => to.includes(tierKey))) {
      // Collect "CC" recipients based on tiers
      const users = await getUserQuery(
        delivery,
        to.filter((tierKey) => ["6", "8"].includes(tierKey))
      );
      users.forEach((user) => toEmails.push(user));
    }

    if (project && ["1", "2", "3", "7"].some((tierKey) => cc.includes(tierKey))) {
      // Collect "CC" recipients based on tiers
      const users = await getUserQuery(
        project,
        cc.filter((tierKey) => ["1", "2", "3", "7"].includes(tierKey))
      );
      users.forEach((user) => ccEmails.push(user));
    }

    if (wip && ["4", "5"].some((tierKey) => cc.includes(tierKey))) {
      const users = await getUserQuery(
        wip,
        cc.filter((tierKey) => ["4", "5"].includes(tierKey))
      );
      users.forEach((user) => ccEmails.push(user));
    }

    // if (delivery && ["6"].some((tierKey) => cc.includes(tierKey))) {
    //   const users = await getUserQuery(
    //     delivery,
    //     cc.filter((tierKey) => ["6"].includes(tierKey))
    //   );
    //   users.forEach((user) => ccEmails.push(user));
    // }
    if (delivery && ["6", "8"].some((tierKey) => cc.includes(tierKey))) {
      // Collect "CC" recipients based on tiers
      const users = await getUserQuery(
        delivery,
        cc.filter((tierKey) => ["6", "8"].includes(tierKey))
      );
      users.forEach((user) => ccEmails.push(user));
    }

    if (project && project.smg) {
      const user = await User.findById(project.smg, { email: 1, name: 1, _id: 0 }).exec();
      ccEmails.push(user);
    }

    // Fetch customer data
    let customerName = "";
    let customerAlias = "";
    if (project) {
      const { customerIsTemp, customerId } = project;
      const customerModel = customerIsTemp ? CustomerTemp : Customer;
      const customer = await customerModel.findOne({ _id: customerId }, { name: 1, alias: 1, _id: 0 }).exec();

      customerName = customer?.name || "";
      customerAlias = customer?.alias || "";
    }

    // Construct email subject
    const subject =
      mailTemplate[event]?.subject
        .replace("(project)", event)
        .replace("(event)", project?.projectName || "")
        .replace("(customer)", customerAlias.trim() !== "" ? customerAlias : customerName) ||
      `NIG: ${event}: ${customerAlias.trim() !== "" ? customerAlias : customerName}>${project?.projectName || ""}`;

    toEmails = toEmails.filter((obj, index, self) => index === self.findIndex((o) => o.email === obj.email));

    //ref https://www.freecodecamp.org/news/how-to-create-a-responsive-html-email-template/
    const body = delivery
      ? deliveryTemplate(delivery, toEmails, mailTemplate, event, constructUrl)
      : defaultTemplate({
          toEmails,
          project,
          customerAlias,
          customerName,
          mailTemplate,
          event,
          wip,
          delivery,
          constructUrl,
        });

    const debugMailCc = process.env.DEBUG_MAIL_CC ? process.env.DEBUG_MAIL_CC.split(",") : [];
    const toCC = [...new Set([...ccEmails.map((user) => user.email), ...debugMailCc])];
    console.log({
      event,
      to: toEmails.map((user) => user.email),
      cc: toCC,
      subject,
      bodyHtml: body.replace("\\n", ""),
    });

    return true;
  } catch (error) {
    debug(`Error in sendMail: ${error.message}`);
    throw error;
  }
};
