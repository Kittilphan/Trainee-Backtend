const axios = require("axios");
const https = require("https");

async function AuthLDAP({ username, userPassword }) {
  try {
    // Create an HTTPS agent
    const agent = new https.Agent({
      rejectUnauthorized: false,
    });

    const url = process.env.LDAP_API_URL || "http://localhost/auth-api/ldap";
    const response = await axios.post(
      url,
      {
        username,
        password: userPassword,
      },
      {
        headers: {
          "Content-Type": "application/json",
        },
        httpsAgent: agent, // Use the HTTPS agent
      }
    );

    // Handle successful response
    if (response.data) {
      return response.data;
    } else {
      throw new Error("Authentication failed");
    }
  } catch (error) {
    // Handle errors (e.g., network issues or failed authentication)
    if (error.status === 400) throw new Error("Login credentials failed.\n Please check your username and password.");

    throw new Error(`Error during authentication: ${error.message}`);
  }
}

module.exports = AuthLDAP;
