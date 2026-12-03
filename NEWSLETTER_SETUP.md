# Newsletter sender — setup and use

GuruJal sends its newsletter straight from the website. Every email
shows **GuruJal** as the sender name, carries the team signature, and
replies go to communications@gurujal.org. The website sends one
personal email per contact through a sending account: either
**Resend** (already used by the Contact Us form — no mailbox needed)
or any mailbox GuruJal owns.

- **Sender page:** <https://www.gurujal.org/admin/newsletter> (password protected,
  not linked anywhere, hidden from Google)
- **Unsubscribe page:** `/unsubscribe` — linked from the bottom of every email
- **Opt-outs and the send log** are stored in the site's existing Sanity
  project (Studio → *Newsletter unsubscribe*)

---

## 1. Choose the sending account

### Option A — Resend (simplest: nothing to set up on a mailbox)

The Contact Us form already uses Resend, so gurujal.org may already
be verified there (see CONTACT_FORM_SETUP.md).

1. resend.com → **Domains**: check `gurujal.org` shows **Verified**.
2. **API Keys → Create API Key** (Sending access). Copy it.
3. Settings: `SMTP_HOST=smtp.resend.com`, `SMTP_PORT=465`,
   `SMTP_USER=resend`, `SMTP_PASS=<the API key>`,
   `NEWSLETTER_FROM=newsletter@gurujal.org`.
4. Check the plan: Resend's free plan allows only a small number of
   emails a day and a month (at the time of writing 100/day, 3,000/month).
   Sending ~4,800 at once needs a paid plan for that month — or set the
   page's daily limit to 100 and let it run over several weeks.

### Option B — a mailbox GuruJal owns (communications@ or any other)

The website logs in to the mailbox like a phone's mail app does. Most
providers require an **app password** (a separate password just for
this) rather than the normal one. `NEWSLETTER_FROM` is then that same
mailbox address.

**Google Workspace (Gmail)**
1. Sign in to <https://myaccount.google.com> as communications@gurujal.org.
2. **Security → 2-Step Verification** — turn it on if it isn't.
3. **Security → App passwords** — create one named `gurujal website`.
   Copy the 16-character password.
4. Settings: `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`.
5. Also check **DKIM** is switched on: Google Admin console → Apps →
   Google Workspace → Gmail → Authenticate email. Without it, mail
   is far more likely to go to spam.

**Microsoft 365 (Outlook)**
1. Microsoft 365 admin centre → Users → communications@gurujal.org →
   Mail → **Manage email apps** → tick **Authenticated SMTP**.
2. If the account uses multi-factor sign-in, create an app password
   at <https://mysignins.microsoft.com/security-info>.
3. Settings: `SMTP_HOST=smtp.office365.com`, `SMTP_PORT=587`.

**GoDaddy / Zoho / other**
Use the "outgoing mail (SMTP) server" your provider lists — e.g.
`smtpout.secureserver.net` (GoDaddy) or `smtp.zoho.in` (Zoho) — with
port 465.

## 2. Add the settings to Vercel

Vercel → the gurujal project → **Settings → Environment Variables**,
for **Production**:

| Name | Value |
| --- | --- |
| `SMTP_HOST` | from step 1, e.g. `smtp.resend.com` or `smtp.gmail.com` |
| `SMTP_PORT` | `465` (or `587` for Microsoft 365) |
| `SMTP_USER` | `resend` (Resend) or the mailbox address |
| `SMTP_PASS` | the Resend API key or the mailbox's app password |
| `NEWSLETTER_FROM` | the sender address, e.g. `newsletter@gurujal.org` (the name shown is always "GuruJal") |
| `NEWSLETTER_REPLY_TO` | optional — where replies go; default `communications@gurujal.org` |
| `NEWSLETTER_ADMIN_PASSWORD` | a strong password the comms team will use to open the sender page |
| `NEWSLETTER_SECRET` | a long random string (40+ characters). It signs the unsubscribe links — **never change it** after a newsletter has gone out, or old unsubscribe links stop working |

`SANITY_WRITE_TOKEN` is already set for the publication forms; the
newsletter uses it too.

Then **redeploy** (Deployments → ⋯ → Redeploy) so the settings take effect.

## 3. Send a newsletter

1. Upload the newsletter PDF to the site (e.g. `public/uploads/2026/12/…pdf`)
   — this edition is already at
   `https://www.gurujal.org/uploads/2026/12/GuruJal-Gazette-July-October-2026.pdf`.
2. Open `/admin/newsletter` and sign in. The page confirms it can log in to
   the mailbox.
3. **Write the email.** The July–October 2026 edition is pre-filled.
   `{{NAME}}` becomes each person's first + last name from the list, or
   "Friend / Partner" when there's none. The signature and unsubscribe
   link are added automatically. The preview on the right is exactly what
   people receive.
4. **Send a test** to yourself. Open it on a phone and a computer, click the
   button and icons, and check it isn't in spam.
5. **Upload the contact list** as a CSV with an `EMAIL` column (and
   optionally `FIRSTNAME`, `LASTNAME`). From Excel: *File → Save As →
   CSV UTF-8*.
6. **Send to everyone.** It sends in small batches and stops at the daily
   limit you set. Keep the tab open while it runs.

### The daily limit

Email providers cap how many emails one mailbox may send per day —
Google Workspace allows 2,000 (including normal mail), Microsoft 365
allows more per day but sends more slowly. The page defaults to 1,800.
When it stops for the day, come back the next day, sign in, upload the
same list and press **Resume**. ~4,800 contacts take about three days
on Google Workspace.

The site keeps a log of who each edition went to, so **nobody gets the
same edition twice** — even if you resume from a different computer.
An edition is identified by its PDF link, so each new edition needs its
own PDF link.

### Watching progress

While it sends, step 4 on the page shows **Sent / Unsubscribed (skipped) /
Failed / Still to send**, a progress bar and **Sent today**, updating
after every batch of 10. **Download report (CSV)** lists every address
with its status.

### Results: delivered, opened, clicked

Step 5, **Results**, shows for the edition (identified by its PDF link):

- **Sent**: emails the site handed to the mailbox.
- **Bounced**: addresses whose delivery-failure notice came back to the
  sending mailbox. The site reads these notices itself over IMAP, with
  the same login as sending (Google Workspace allows this by default).
- **Delivered**: sent minus bounced.
- **Opened**: people whose email loaded its images (or who clicked).
  Approximate: image blocking hides some opens, and Apple Mail can
  count some on its own.
- **Clicked the button**: people who opened the PDF from the email. Exact.

Press **Refresh** to update; opens and clicks keep coming in for days.
**Download results (CSV)** gives the same per address. Test emails are
not counted. Opens and clicks are stored in Sanity as private
`newsletterEvent` records.

### Unsubscribes

Every email has an **Unsubscribe** link, and Gmail/Outlook/Yahoo also
show their own unsubscribe button next to the sender. Either way the
address is added to *Newsletter unsubscribe* in Sanity Studio, and the
sender skips it from then on. To add someone back (only if they ask),
delete their entry there.
