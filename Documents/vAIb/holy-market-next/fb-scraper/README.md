# fb-scraper

CLI tool to scrape a Facebook group for posts containing specific keywords using Playwright.

Important: Scraping Facebook may violate Facebook's Terms of Service and could lead to account restrictions. Use at your own risk and ensure you have permission to access and automate against the content you scrape.

## Setup

1. From repository root, install dependencies for this sub-project:

```bash
cd fb-scraper && npm i
npm run pw:install
```

2. Create a `.env` file (optional) to provide credentials for first-time login:

```env
FB_EMAIL=your_email@example.com
FB_PASSWORD=your_password
# Optional: use cookie-based session storage instead of credentials
STORAGE_STATE=storage-state.json
```

3. Perform interactive login once to create a persistent session:

```bash
npm run login -- --group "https://www.facebook.com/share/g/16pJBUw9Mi/?mibextid=wwXIfr"
```

- This opens a visible Chromium window. Complete any MFA/verification if prompted. The session is saved to `storage-state.json` by default.

## Scrape by keywords

```bash
npm run scrape -- \
  --group "https://www.facebook.com/share/g/16pJBUw9Mi/?mibextid=wwXIfr" \
  --keywords "discount,holy market,christian,job" \
  --maxPosts 200 \
  --output results.json
```

### Options
- `--group` (required): Facebook group URL
- `--keywords`: Comma-separated list of keywords (case-insensitive)
- `--maxPosts`: Max number of posts to collect while scrolling (default 100)
- `--output`: Output file path for JSON results (default stdout)
- `--headless`: Run Chromium headless (default true for scrape; login always shows UI)
- `--storage`: Custom storage state file (default `storage-state.json`)

## Output shape

```json
[
  {
    "postId": "pfbid02...",
    "author": "John Doe",
    "timestamp": "2025-10-23T12:34:56.000Z",
    "permalink": "https://www.facebook.com/groups/.../posts/...",
    "text": "... post content ...",
    "matchedKeywords": ["christian", "job"]
  }
]
```

## Notes
- You must be a member of the group to access its content.
- Facebook markup changes often; selectors may need periodic updates.
- Consider rate limiting and respectful automation to avoid lockouts.
- Avoid storing credentials in plaintext; prefer interactive login and saved storage state.

