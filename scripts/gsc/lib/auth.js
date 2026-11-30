import fs from 'node:fs';
import { google } from 'googleapis';

export async function getAuthClient(scopes) {
  const saPath =
    process.env.GSC_SERVICE_ACCOUNT_PATH ||
    process.env.GOOGLE_APPLICATION_CREDENTIALS;

  if (saPath && fs.existsSync(saPath)) {
    const auth = new google.auth.GoogleAuth({ keyFile: saPath, scopes });
    return auth.getClient();
  }

  if (process.env.GSC_SERVICE_ACCOUNT_JSON) {
    const credentials = JSON.parse(process.env.GSC_SERVICE_ACCOUNT_JSON);
    const auth = new google.auth.GoogleAuth({ credentials, scopes });
    return auth.getClient();
  }

  if (
    process.env.GSC_CLIENT_ID &&
    process.env.GSC_CLIENT_SECRET &&
    process.env.GSC_REFRESH_TOKEN
  ) {
    const oauth2Client = new google.auth.OAuth2(
      process.env.GSC_CLIENT_ID,
      process.env.GSC_CLIENT_SECRET
    );
    oauth2Client.setCredentials({ refresh_token: process.env.GSC_REFRESH_TOKEN });
    return oauth2Client;
  }

  try {
    const auth = new google.auth.GoogleAuth({ scopes });
    return await auth.getClient();
  } catch {
    throw new Error(
      'Missing GSC Auth Credentials in .env! Specify GOOGLE_APPLICATION_CREDENTIALS, GSC_SERVICE_ACCOUNT_PATH, GSC_SERVICE_ACCOUNT_JSON, or GSC_CLIENT_ID + GSC_CLIENT_SECRET + GSC_REFRESH_TOKEN.'
    );
  }
}
