# GuruJal Assistant (AI chatbot) — setup

> **Currently switched off (kept as a backup).** The site now uses the
> Hedwigflow chat + voice widget (`src/components/hedwigflow-widget.tsx`).
> The assistant's code is in `src/components/gurujal-assistant.tsx` and
> `/api/chat`, which answers 404 until switched back on. To bring it back:
>
> 1. In `src/components/floating-tools.tsx`, render `<GuruJalAssistant />`
>    (imported from `./gurujal-assistant`) next to `<LanguagePicker />`.
> 2. In `src/components/site-chrome.tsx`, remove `<HedwigflowWidget />`.
> 3. In Vercel, add `GURUJAL_ANTHROPIC_KEY` (step 2 below) and
>    `GURUJAL_ASSISTANT_ENABLED` = `true`, then redeploy.

The round button at the bottom-right of every page opens the GuruJal
Assistant. Visitors can ask questions in English, Hindi or Hinglish.
It answers using **Claude Haiku** (Anthropic), drawing only on the
website's own pages, and links to the relevant pages.

Until it is set up, or if the AI can't be reached, it still works as a
site search: it shows the pages that match the question.

## 1. Create an API key

1. Sign in at <https://console.anthropic.com> (create an organisation for GuruJal).
2. **Billing**: add a card and buy a small amount of credit (e.g. $10).
3. **Settings → Limits**: set a **monthly spend limit** (e.g. $10). This
   is the hard cap: the API stops once it is reached.
4. **API Keys → Create Key**, name it `gurujal website`. Copy it.

## 2. Add it to Vercel

Vercel → the gurujal project → **Settings → Environment Variables**, for **Production**:

| Name | Value |
| --- | --- |
| `GURUJAL_ANTHROPIC_KEY` | the key from step 1 (starts with `sk-ant-api03-`). This name is used rather than `ANTHROPIC_API_KEY` so no team-wide setting or integration can override it. |
| `CHATBOT_MONTHLY_LIMIT` | optional. Most questions answered per month; default `5000`. After that, the assistant shows page links instead of AI answers until the 1st. |

Then **redeploy** (Deployments → ⋯ → Redeploy).

## What it costs

Each question sends the visitor's question plus the text of the few
best-matching pages (about 11,000 tokens) and gets a short answer back.
That is roughly **₹0.10 (about $0.001) per question**, so 3,000 questions
a month is about $3. The monthly counter is kept in Sanity
(`SANITY_WRITE_TOKEN`, already set).

Other guards: each visitor can ask 15 questions per 10 minutes, and each
question is limited to 1,000 characters.

## Keeping its knowledge current

The assistant knows what is in `public/search-index.json`. After adding
or changing pages, refresh it:

```bash
npm run dev
```

```bash
npm run search:index
```

Then commit the updated `public/search-index.json`. New pages must be
added to the `ROUTES` list in `scripts/build-search-index.mjs`.

The instructions the assistant follows (tone, languages, what not to
discuss) are at the top of `src/app/api/chat/route.ts`.
