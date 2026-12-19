# Google Business Profile API

## Status
- Requested 2026-12-19, **case 2-0116000042249**. Google's review takes about 7–10 business days. Don't file a second request: add anything by replying to the case email.
- Project: `content-engine-494301`, number `521894314455` (the same project as the Search Console service account).
- The form only asked for one profile (Nyköping). Access is granted to the Cloud project, not to one profile: once approved, the API reaches every profile that the signed-in Google account manages, so all 3.
- **How to tell it's approved:** the case email, or in Cloud Console → APIs & Services → My Business Account Management API → Quotas: 0 QPM means not yet, 300 QPM means approved. A rejection says what to fix before you re-apply.

## After approval (Claude does all of it except step 3)
1. Enable these in project `content-engine-494301` (https://console.cloud.google.com/apis/library?project=content-engine-494301): Google My Business API (only visible once approved), My Business Account Management API, My Business Business Information API, My Business Notifications API, My Business Verifications API, My Business Place Actions API, plus **Business Profile Performance API** for insights. Enabling needs a person with project rights (the service account can't), so Simon clicks Enable once per API from a list of links.
2. The OAuth consent screen (External, app name "Medidraken intern", Simon's address as test user) and an OAuth client ID of type **Desktop app**. Simon creates these in the console, about 2 minutes, from a link list.
3. **One consent from Simon's Google account**, the one that owns the 3 profiles: a local script (loopback redirect) opens the consent URL with scope `https://www.googleapis.com/auth/business.manage`, Simon clicks Allow, and the script saves the refresh token.
4. Store in `~/.config/secrets.env` (never in the repo): `GBP_CLIENT_ID`, `GBP_CLIENT_SECRET`, `GBP_REFRESH_TOKEN`. While the consent screen is in "Testing", refresh tokens expire after 7 days, so publish the app ("In production"; it needs no verification for your own use with one user) or redo step 3 when the token expires.
5. Smoke test: list accounts → locations (expect 3), then read reviews and performance for one location.
6. Then build what `todos.md` lists: posts, photos, review replies, numbers per profile, and a small dashboard.

Sources: developers.google.com/my-business/content/prereqs and /basic-setup (read 2026-12-19).
