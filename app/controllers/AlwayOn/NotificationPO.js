const WIPModel = require("../../models/WIP");
const Project = require("../../models/Project");
const Customer = require("../../models/Customer");
const User = require("../../models/User");
const { sendMail } = require("../sendMail");

exports.notificationPO = async () => {
  const wipList = await WIPModel.find({ filePO: null, poChecked: 1 }, { projectId: 1, saleOwner: 1, wipNumber: 1 });
  for (const wip of wipList) {
    const emp = await User.findById(wip.saleOwner, { name: 1, email: 1 });
    const { projectName, customerId } = await Project.findById(wip.projectId, { projectName: 1, customerId: 1 });
    const { name } = await Customer.findById(customerId, { name: 1 });
    sendMail({
      event: "Notification about PO/pif",
      to: emp.email,
      subject: `NIG:${name}>${projectName}>${wip.wipNumber}`,
      body: `Dear ${emp.name}\n\nWe have to provided PO/Pif for the following job details:\n\nProject: ${projectName}\nCustomer: ${name}\n WIP: ${wip.wipNumber}\n\nSee Project details or click following URL:\n${process.env.WEB_URI}/projects/${wip.projectId}\n\nSee WIP details or click following URL:\n${process.env.WEB_URI}/projects/${wip.projectId}/wip/${wip._id}`,
    });
  }
};
