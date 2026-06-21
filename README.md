# Deckhand

A small app that turns a one-line description into a structured, professional slide deck — and exports a real, editable .pptx file. Built for people who find PowerPoint stressful.

## What's in this project
- `pages/index.js` — the app's UI (input form, slide previews, regenerate, export)
- `pages/api/generate.js` — server-side route that calls the Claude API. Your API key lives only here, never in the browser.
- `package.json` — dependencies (Next.js, React, the Anthropic SDK, and PptxGenJS for building the .pptx file)

## Run it locally (optional, to test before deploying)
```
npm install
cp .env.local.example .env.local
# edit .env.local and paste in your real Anthropic API key
npm run dev
```
Then open http://localhost:3000

## Deploy it for real (so you get a public URL)

### 1. Get an Anthropic API key
- Go to https://console.anthropic.com
- Sign up, then go to **API Keys** → **Create Key**
- Add a small amount of billing credit (this is separate from any claude.ai subscription — it's pay-as-you-go for API usage)
- Copy the key (starts with `sk-ant-...`)

### 2. Put this project on GitHub
- Create a free account at https://github.com if you don't have one
- Create a new repository (e.g. `deckhand`)
- Upload this project's files to it (via the GitHub website's "upload files" button, or `git push` if you're comfortable with git)

### 3. Deploy on Vercel
- Create a free account at https://vercel.com (you can sign up directly with your GitHub account)
- Click **Add New Project**, select your `deckhand` GitHub repo, click **Import**
- Before clicking Deploy, open **Environment Variables** and add:
  - Name: `ANTHROPIC_API_KEY`
  - Value: your key from step 1
- Click **Deploy**

In a minute or two you'll get a live URL like `https://deckhand-yourname.vercel.app` — that's your real, working website.

### Updating it later
Any time you push new changes to the GitHub repo, Vercel automatically redeploys the site with the update.

## Cost
- Vercel: free tier is enough for personal/single-user use
- Anthropic API: pay-as-you-go, billed per use — a typical generated deck costs a fraction of a cent to a few cents depending on length
