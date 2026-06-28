const defaultTemplate = ({
  toEmails,
  project,
  customerAlias,
  customerName,
  mailTemplate,
  event,
  wip,
  delivery,
  constructUrl,
}) => {
  const body = `<table width="100%" border="0" cellspacing="0" cellpadding="0">
        <tr>
            <td align="center" style="padding: 20px;">
                <table class="content" width="600" border="0"
                    cellspacing="0" cellpadding="0"
                    style="border-collapse: collapse; border: 1px solid #cccccc;">
                    <!-- Header -->
                    <tr>
                        <td class="header"
                            style="background-color: #345C72; padding: 40px; text-align: center; color: white; font-size: 24px;">
                            Proj Connect
                        </td>
                    </tr>

                    <!-- Body -->
                    <tr>
                        <td class="body"
                            style="padding: 8px 40px; text-align: left; font-size: 16px; line-height: 1.6;">
                            Dear ${toEmails.map((user) => user.name?.split(" ")[0]).join(", ")}, <br><br>
                            ${mailTemplate[event]?.body || ""}<br><br>

                            Project: ${project.projectName}<br>
                            Customer: ${
                              customerAlias.trim() !== "" ? `${customerAlias} / ` : ""
                            }${customerName}<br><br>   

                            ${project.description ? `Description: ${project.description} <br><br>` : ""}
                            ${project.scopeOfWork ? `Scope of Work: ${project.scopeOfWork} <br><br>` : ""}
                            ${project.outOfWork ? `Out of Work: ${project.outOfWork} <br><br>` : ""}
                        </td>
                    </tr>
                    
                    <tr>
                        <td class="body" style="padding: 8px 40px;">
                            ${
                              project
                                ? `See Project <u>details</u> or click the following URL: ${constructUrl(
                                    "project",
                                    project._id
                                  )}<br><br>`
                                : ""
                            }
                            ${
                              wip
                                ? `See WIP <u>details</u> or click the following URL: ${constructUrl(
                                    "wip",
                                    project._id,
                                    wip._id
                                  )}<br><br>`
                                : ""
                            }
                            ${
                              delivery
                                ? `See Delivery Request <u>details</u> or click the following URL: ${constructUrl(
                                    "delivery",
                                    null,
                                    null,
                                    delivery._id
                                  )}<br><br>`
                                : ""
                            }
                        </td>
                    </tr>
                    <!-- Footer -->
                    <tr>
                        <td class="footer"
                            style="background-color: #333333; padding: 40px; text-align: center; color: white; font-size: 14px;">
                            Copyright &copy; 2024 | Datapro Computer Systems
                            Co., Ltd.
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>`;

  return body;
};

const deliveryTemplate = (
  {
    _id,
    status,
    deliveryAt,
    expectCompleteAt,
    implementation,
    projectName,
    customerName,
    site,
    address,
    contactPerson,
    jobRequestDetail,
    remark,
    xoNumbers,
    xoItems,
  },
  toEmails,
  mailTemplate,
  event,
  constructUrl
) => {
  const options = {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  };

  const formattedTime = deliveryAt.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const formattedDate = deliveryAt
    .toLocaleDateString("en-GB", {
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
    .replace(",", "");

  const displayDate = `${formattedTime} ${formattedDate}`;
  return `
    <table width="100%" border="0" cellspacing="0" cellpadding="0">
      <tr>
        <td align="center" style="padding: 20px;">
          <table class="content" width="600" border="0" cellspacing="0" cellpadding="0" style="border-collapse: collapse; border: 1px solid #cccccc;">
            <!-- Header -->
            <tr>
              <td class="header" style="background-color: #345C72; padding: 40px; text-align: center; color: white; font-size: 24px;">
                Proj Connect
              </td>
            </tr>
            <!-- Body -->
            <tr>
              <td align="center" style="padding: 20px;">
                <section align="left" style="padding: 20px; max-width: 800px; font-family: Arial, sans-serif;">
                  Dear ${toEmails.map((user) => user.name?.split(" ")[0]).join(", ")}, <br><br>
                  ${mailTemplate[event]?.body || ""}<br><br>

                  <p style="font-size: 16px;">Delivery request information:</p>

                  ${
                    status
                      ? `<p><strong style="display: inline-block; min-width: 150px;">Delivery Status:</strong> ${status}</p>`
                      : ""
                  }
                  ${
                    deliveryAt
                      ? `<p><strong style="display: inline-block; min-width: 150px;">Delivery Date:</strong> ${displayDate}</p>`
                      : ""
                  }
                  ${
                    expectCompleteAt
                      ? `<p><strong style="display: inline-block; min-width: 150px;">Expected Completion Date:</strong> ${
                          expectCompleteAt === 1 ? "Yes" : "No"
                        }</p>`
                      : ""
                  }
                  <p><strong style="display: inline-block; min-width: 150px;">Implementation:</strong> ${
                    implementation === 1 ? "Yes" : "No"
                  }</p>
                  ${
                    projectName
                      ? `<p><strong style="display: inline-block; min-width: 150px;">Project Name:</strong> ${projectName}</p>`
                      : ""
                  }
                  ${
                    customerName
                      ? `<p><strong style="display: inline-block; min-width: 150px;">Customer Name:</strong> ${customerName}</p>`
                      : ""
                  }
                  ${
                    site ? `<p><strong style="display: inline-block; min-width: 150px;">Site:</strong> ${site}</p>` : ""
                  }
                  ${
                    address
                      ? `<p><strong style="display: inline-block; min-width: 150px;">Address:</strong> ${address}</p>`
                      : ""
                  }
                  ${
                    contactPerson
                      ? `<p><strong style="display: inline-block; min-width: 150px;">Contact Person:</strong> ${contactPerson}</p>`
                      : ""
                  }
                  ${
                    jobRequestDetail
                      ? `<p><strong style="display: inline-block; min-width: 150px;">Job Request Details:</strong> ${jobRequestDetail}</p>`
                      : ""
                  }
                  ${
                    remark
                      ? `<p><strong style="display: inline-block; min-width: 150px;">Remark:</strong> ${remark}</p>`
                      : ""
                  }

                  ${
                    xoNumbers
                      ?.map(
                        (xoNumber) => `
                    <div style="padding-top: 10px;">
                      <h3 style="text-align: left; color: #333;">XO Number: ${xoNumber}</h3>
                      ${
                        xoItems && xoItems[xoNumber] && xoItems[xoNumber].length > 0
                          ? `
                        <table width="100%" cellpadding="5" cellspacing="0" style="border-collapse: collapse; margin-top: 10px;">
                          <thead>
                            <tr style="background-color: #f7f7f7;">
                              <th style="border: 1px solid #ddd; padding: 8px; text-align: left;">Product Name</th>
                              <th style="border: 1px solid #ddd; padding: 8px; text-align: left;">Description</th>
                            </tr>
                          </thead>
                          <tbody>
                            ${xoItems[xoNumber]
                              .map(
                                (item) => `
                              <tr>
                                <td style="border: 1px solid #ddd; padding: 8px;">${item.productName}</td>
                                <td style="border: 1px solid #ddd; padding: 8px;">${item.description}</td>
                              </tr>
                            `
                              )
                              .join("")}
                          </tbody>
                        </table>
                      `
                          : ""
                      }
                    </div>
                  `
                      )
                      .join("") || ""
                  }

                  <br><br> More details in the Delivery Request <u>details</u><br><br>

                  See Delivery Request <u>details</u> or click the following URL:<br>
                  ${constructUrl("delivery", null, null, _id)}<br><br>
                </section>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>`;
};

module.exports = { defaultTemplate, deliveryTemplate };
