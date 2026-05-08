# LR Leads CRM — Setup & Operations Guide

This site now captures website leads, logs them into a Google Sheet "CRM," and texts you (and emails you) the moment a lead arrives.

## How it works

```
Customer fills form on lrmobileweldingcontracting.com
            │
            ▼
  /.netlify/functions/lead  (serverless, free)
            │
   ┌────────┼────────────────┐
   ▼        ▼                ▼
Google    Text to       Email to
Sheet     5129656429    lrmobilewelding
"LR       @txt.att.net  @yahoo.com
Leads     (free SMS     (full lead
CRM"      via AT&T)     details)
```

## One-time setup (do this once)

You need to add 6 environment variables in Netlify. They tell the function how to write to your Google Sheet and how to send email/SMS.

### 1. Create the Google Sheet

1. Go to [sheets.google.com](https://sheets.google.com) → blank sheet.
2. Rename it: **LR Leads CRM**.
3. Rename the first tab (bottom-left) to **Leads**.
4. Paste this header row into row 1, columns A–M:

```
Date | Name | Phone | Email | Service | Location | Message | Source | Status | Notes | Last Contact | Quote $ | Close Date
```

5. Copy the **Sheet ID** from the URL — it's the long string between `/d/` and `/edit`:
   `https://docs.google.com/spreadsheets/d/THIS_PART_HERE/edit`

### 2. Create a Google service account (so the website can write to the sheet)

1. Go to [Google Cloud Console](https://console.cloud.google.com/) → create a new project called `lr-leads-crm`.
2. Enable the **Google Sheets API**: APIs & Services → Library → search "Google Sheets API" → Enable.
3. Create a service account: APIs & Services → Credentials → Create Credentials → Service Account. Name it `lr-leads-writer`.
4. Skip the optional steps and click Done.
5. Click into the new service account → Keys tab → Add Key → Create New Key → JSON. A `.json` file downloads. Keep it safe — this is `GOOGLE_SERVICE_ACCOUNT_KEY`.
6. Open the JSON file, copy the value of `client_email` (looks like `lr-leads-writer@lr-leads-crm.iam.gserviceaccount.com`).
7. Open your **LR Leads CRM** sheet → Share → paste that email → give it **Editor** access. This is what lets the website write to the sheet.

### 3. Create a Gmail app password (so the function can send email/SMS)

1. The notifications need to be sent from a Gmail address. If you don't have one for the business, create one (e.g., `lrmobilewelding.bot@gmail.com`).
2. Turn on 2-Step Verification: [myaccount.google.com/security](https://myaccount.google.com/security).
3. Go to [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords).
4. Create an app password named "LR Leads". Copy the 16-character code (no spaces) — this is `SMTP_PASS`.

### 4. Add Netlify environment variables

Netlify → site `candid-cuchufli-4e88d3` → Site settings → Environment variables → Add a variable. Add these six:

| Variable                       | Value |
|--------------------------------|-------|
| `GOOGLE_SHEET_ID`              | The sheet ID from step 1 |
| `GOOGLE_SERVICE_ACCOUNT_KEY`   | The **entire** contents of the service-account JSON file from step 2 (paste as one value; Netlify accepts multi-line) |
| `SMTP_USER`                    | Your sender Gmail address |
| `SMTP_PASS`                    | The 16-char app password from step 3 |
| `OWNER_SMS_TO`                 | `5129656429@txt.att.net` |
| `OWNER_EMAIL_TO`               | `lrmobilewelding@yahoo.com` |

After adding variables, trigger a redeploy: Deploys → Trigger deploy → Deploy site.

### 5. (Optional) Make the Sheet pretty

In your **Leads** tab:

- Select column I (Status) → Data → Data validation → Dropdown → add: `New, Contacted, Site Visit, Quoted, Negotiating, Won, Lost`.
- Format → Conditional formatting → highlight rows where Status = New (light yellow), Won (light green), Lost (light gray).
- Freeze row 1: View → Freeze → 1 row.
- Resize columns G (Message) and J (Notes) wider.

## Pipeline workflow

When a lead comes in, you'll get a text within seconds. Then:

1. Open the LR Leads CRM sheet on your phone.
2. Find the new row at the bottom (Status = "New").
3. Call/text the customer.
4. Update **Status** → "Contacted", add a note in **Notes** with what you discussed.
5. After a site visit, Status → "Site Visit". After sending a quote, Status → "Quoted" + fill in **Quote $**.
6. When the deal closes (or doesn't), Status → "Won" or "Lost" + fill in **Close Date**.

## Test it

After deploying with env vars set, go to your live site, fill in the contact form with your own info, and submit. You should:

- See "Got it — we received your project details" on the page.
- Get a text on your phone within a minute.
- Get an email at lrmobilewelding@yahoo.com.
- See a new row in the LR Leads CRM sheet.

If any channel fails, check Netlify → Functions → `lead` → Logs for the specific error.

## Costs

- Netlify Functions: free (125k requests/month free tier).
- Google Sheets API: free.
- Gmail SMTP: free (500 emails/day).
- AT&T email-to-SMS: free.

**Total: $0/month.**

## Future upgrades (optional)

- Switch SMS to Twilio (~$0.01/text) for guaranteed delivery if AT&T's gateway ever goes flaky.
- Add an admin dashboard view (replace the Sheet with a real CRM page) when you outgrow rows.
- Auto-reply to the customer with a confirmation email.
