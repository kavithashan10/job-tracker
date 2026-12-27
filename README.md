# Job Tracker

A private board for tracking job applications. Each job gets an AI-written application kit: a tailored cover letter, rewritten resume bullets, five likely interview questions and a one-page company brief.

Everything stays on this computer. The only thing sent online is the text needed to write a kit, which goes to the AI service you choose (Google Gemini or OpenRouter).

## Starting the app

1. Double-click **`start.bat`** in this folder.
2. A black window opens. Leave it open while you use the app. The first start takes a few minutes; after that it's quick.
3. Your browser opens **http://localhost:3000**. If it doesn't, type that address in yourself.

To stop the app, close the black window.

> If the window says Node.js is missing, install the **LTS** version from https://nodejs.org, then double-click `start.bat` again.

## One-time setup (inside the app)

Click **Settings** in the top right.

1. **Your name**: used to sign cover letters.
2. **Resume**: drop in your PDF or Word (.docx) resume. Check the text it shows and fix anything that came out wrong.
3. **AI key**: under **AI connection**, pick a service:
   - **Google Gemini (free).** This is the default.
     - Go to https://aistudio.google.com/apikey and sign in with your Google account.
     - Click **Create API key** and copy the key. It starts with `AIza`.
     - The free tier has daily limits. Google may use what you send on the free tier to improve its products.
   - **OpenRouter (paid).**
     - Add a few dollars of credit at https://openrouter.ai. Each kit costs a few cents.
     - Create a key at https://openrouter.ai/keys.
   - Paste the key into Settings, click **Save key**, then **Test connection**.

## Everyday use

- **Add job** (top right): paste the job's link and click **Read posting**. AI fills in the title, company and description. Check them, then click **Add to Wishlist**.
  - Some sites, like LinkedIn, don't allow this. For those, copy the job text from the page and use **Paste text** instead.
- **Drag** cards between Wishlist → Applied → Interviewing → Offer → Rejected.
- **Click a card** to edit details and notes, and to **Generate kit**.
  - The kit appears in four tabs.
  - Every change you make is saved automatically.

## Your data

- All jobs, your resume and your key are stored in `data/db.json` in this folder.
- To back up, copy that file somewhere safe.
- To move to a new computer, copy the whole folder.
