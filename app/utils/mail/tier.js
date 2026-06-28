const tier = {
  1: { type: "field", fields: ["saleOwner"] },
  2: { type: "field", fields: ["pmProject", "presaleLeaders", "cablingLeader", "dataCenterLeader"] },
  3: { type: "field", fields: ["presales", "cabling", "dataCenter"] },
  4: {
    type: "role",
    roles: {
      infra: ["engineer-leader-supervisor"],
      cablig: ["cabling-leader"],
      dataCenter: ["data-center-leader"],
    },
  },
  5: {
    type: "field",
    fields: [
      "engineerOwner",
      "engineerConsult",
      "engineerAdditional",
      "cablingOwner",
      "cablingConsult",
      "cablingAdditional",
      "datacenterOwner",
      "datacenterConsult",
      "datacenterAdditional",
    ],
  },
  6: { type: "field", fields: ["designated"] }, // delivery.designated now
  7: { type: "role", roles: ["project-manager-leader"] },
  8: { type: "field", fields: ["ccto"] }, // delivery.ccto now
};

module.exports = tier;
