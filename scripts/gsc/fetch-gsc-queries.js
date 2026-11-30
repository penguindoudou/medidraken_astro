import fs from 'node:fs';
import path from 'node:path';
import { google } from 'googleapis';
import dotenv from 'dotenv';
import { getAuthClient } from './lib/auth.js';
import { GSC_ROW_LIMIT } from './lib/gsc-api.js';

dotenv.config();

const SITE_URL = process.env.GSC_SITE_URL || 'sc-domain:medidraken.com';

export async function fetchSearchConsoleData(daysBack = 30) {
  try {
    const authClient = await getAuthClient(['https://www.googleapis.com/auth/webmasters.readonly']);
    const searchconsole = google.searchconsole({ version: 'v1', auth: authClient });

    const endDate = new Date().toISOString().split('T')[0];
    const startDateDate = new Date();
    startDateDate.setDate(startDateDate.getDate() - daysBack);
    const startDate = startDateDate.toISOString().split('T')[0];

    console.log(`Fetching GSC performance data for ${SITE_URL} (${startDate} to ${endDate})...`);

    const res = await searchconsole.searchanalytics.query({
      siteUrl: SITE_URL,
      requestBody: {
        startDate,
        endDate,
        dimensions: ['query', 'page'],
        rowLimit: GSC_ROW_LIMIT,
      },
    });

    const rows = res.data.rows || [];
    console.log(`Retrieved ${rows.length} search query/page combinations.`);

    if (rows.length === GSC_ROW_LIMIT) {
      console.warn(
        '⚠️  Response hit the 25,000-row limit — some queries may be missing. ' +
        'Consider narrowing the date range or adding a second dimension filter.'
      );
    }

    const outputDir = path.resolve(process.cwd(), 'plans/gsc-data');
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    let outputFile = path.join(outputDir, `gsc-keywords-${endDate}.json`);

    if (fs.existsSync(outputFile)) {
      // e.g. gsc-keywords-2026-08-04-103022.json
      const now = new Date();
      const ts = now.toISOString().slice(11, 19).replace(/:/g, '');
      const altFile = path.join(outputDir, `gsc-keywords-${endDate}-${ts}.json`);
      console.warn(
        `⚠️  Same-day snapshot already exists at ${path.basename(outputFile)}.\n` +
        `   Saving to ${path.basename(altFile)} instead to avoid overwriting.`
      );
      outputFile = altFile;
    }

    fs.writeFileSync(outputFile, JSON.stringify(rows, null, 2));
    console.log(`Saved GSC data to ${outputFile}`);

    return rows;
  } catch (error) {
    console.error('Error fetching Google Search Console data:', error.message);
    if (error.message.includes('Missing GSC Auth Credentials')) {
      console.log('\n--- Setup Instructions ---');
      console.log('Add one of the following setups to your .env file:');
      console.log('1) GSC_SERVICE_ACCOUNT_PATH=/path/to/key.json');
      console.log('2) GSC_CLIENT_ID, GSC_CLIENT_SECRET, GSC_REFRESH_TOKEN');
      console.log('---------------------------\n');
    }
    throw error;
  }
}

if (process.argv[1] && process.argv[1].endsWith('fetch-gsc-queries.js')) {
  fetchSearchConsoleData().catch(() => process.exit(1));
}
