// event customer project
const mailTemplate = {
  "Assign Presale Leader/PM": {
    subject: "NIG : (event): (customer) > (project)",
    body: "You have been requested to assign presales owner for the following project:",
  },
  "Request Presale": {
    subject: "NIG : (event): (customer) > (project)",
    body: "You have been requested to assign presales owner for the following project:",
  },
  "Request PM Project": {
    subject: "NIG : (event): (customer) > (project)",
    body: "You have been requested to assign PM Manager for the following project:",
  },
  "Assign Presale Owner": {
    subject: "NIG : (event): (customer) > (project)",
    body: "You have been assigned to the following job as Presale Owner:",
  },
  "Assign PM Project": {
    subject: "NIG : (event): (customer) > (project)",
    body: "You have been assigned to the following job as Project Manager Owner:",
  },
  "Create WIP": {
    subject: "NIG : (event): (customer) > (project)",
    body: "You have been requested to assign Engineer owner for the following WIP project",
  },
  "Assign WIP Engineer Owner by Engineer Leader": {
    subject: "NIG : (event): (customer) > (project)",
    body: "You have been assigned to following job as WIP Owner:",
  },
  "Complete WIP by Engineer Owner": {
    subject: "NIG : (event): (customer) > (project)",
    body: "We have completed for the following job:",
  },
  "Request Delivery by Sales": {
    subject: "NIG : (event): (customer) > (project)",
    body: "We have requested delivery task for the following job as details:",
  },
  "Request Delivery by Engineer": {
    subject: "NIG : (event): (customer) > (project)",
    body: "We have requested delivery task for the following job as details:",
  },
};

module.exports = mailTemplate;
