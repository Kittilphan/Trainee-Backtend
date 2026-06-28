const axios = require("axios");
const https = require("https");

async function MailSender({ to = [], cc = [], bcc = [], subject, body, bodyHtml, bodyText, attachments }) {
  try {
    // Create an HTTPS agent
    const agent = new https.Agent({
      rejectUnauthorized: false,
    });

    const url = process.env.MAIL_API_URL || "http://localhost/mail-api/send";
    const response = await axios.post(
      url,
      {
        to,
        cc,
        bcc,
        subject,
        body,
        bodyHtml,
        bodyText,
        attachments,
      },
      {
        headers: {
          "Content-Type": "application/json",
        },
        httpsAgent: agent, // Use the HTTPS agent
      }
    );

    // Handle successful response
    if (response) {
      return response;
    } else {
      throw new Error("Mail sending failed");
    }
  } catch (error) {
    throw new Error(`Error Sending Mail: ${error.message || error}`);
  }
}

module.exports = MailSender;
