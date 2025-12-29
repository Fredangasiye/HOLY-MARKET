import 'dotenv/config';
import { chromium, BrowserContext, Page } from 'playwright';
import yargs from 'yargs/yargs';
import { hideBin } from 'yargs/helpers';
import { existsSync, writeFileSync } from 'fs';
import { resolve } from 'path';

type Args = {
    group: string;
    keywords?: string;
    output?: string;
    maxPosts: number;
    headless: boolean;
    storage: string;
};

type ScrapedPost = {
    postId: string | null;
    author: string | null;
    timestamp: string | null;
    permalink: string | null;
    text: string;
    matchedKeywords: string[];
};

const argv = yargs(hideBin(process.argv))
    .option('group', { type: 'string', demandOption: true, describe: 'Facebook group URL' })
    .option('keywords', { type: 'string', describe: 'Comma-separated keywords' })
    .option('output', { type: 'string', describe: 'Output JSON file (default stdout)' })
    .option('maxPosts', { type: 'number', default: 100, describe: 'Max posts to collect while scrolling' })
    .option('headless', { type: 'boolean', default: true, describe: 'Run Chromium headless' })
    .option('storage', { type: 'string', default: process.env.STORAGE_STATE || 'storage-state.json', describe: 'Storage state file' })
    .help()
    .parseSync() as Args;

function parseKeywords(input?: string): string[] {
    if (!input) return [];
    return input
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => s.toLowerCase());
}

async function assertAuthenticated(context: BrowserContext, page: Page): Promise<void> {
    const cookies = await context.cookies();
    const hasUser = cookies.some((c) => c.name === 'c_user' && c.domain.includes('facebook'));
    if (!hasUser) {
        const bodyText = await page.content();
        if (/You must log in to continue|log in to Facebook/i.test(bodyText)) {
            throw new Error('Not authenticated. Run the login command and complete sign-in.');
        }
    }
}

async function collectPosts(page: Page): Promise<ScrapedPost[]> {
    // Try common containers for feed posts
    const candidateSelectors = [
        '[role="article"]',
        'div[data-pagelet^="FeedUnit_"]',
        'div[aria-posinset]'
    ];
    const locator = page.locator(candidateSelectors.join(','));
    const count = await locator.count();
    const results: ScrapedPost[] = [];

    for (let i = 0; i < count; i++) {
        const post = locator.nth(i);
        const text = (await post.innerText()).trim();

        // Attempt to extract link that looks like a permalink to a post
        const linkHandle = post.locator('a[href*="/posts/"], a[href*="/permalink/"]').first();
        const href = (await linkHandle.count()) > 0 ? await linkHandle.getAttribute('href') : null;
        const postId = href ? (href.match(/posts\/(\d+)/)?.[1] ?? null) : null;

        // Attempt to extract author
        const authorHandle = post.locator('strong a, h3 a, a[role="link"][tabindex="0"]').first();
        const author = (await authorHandle.count()) > 0 ? (await authorHandle.innerText()).trim() : null;

        // Attempt to extract timestamp
        const timeHandle = post.locator('time').first();
        const timestamp = (await timeHandle.count()) > 0 ? ((await timeHandle.getAttribute('datetime')) || null) : null;

        results.push({
            postId,
            author,
            timestamp,
            permalink: href,
            text,
            matchedKeywords: [],
        });
    }

    return results;
}

function filterByKeywords(posts: ScrapedPost[], keywords: string[]): ScrapedPost[] {
    if (keywords.length === 0) return posts;
    return posts
        .map((p) => {
            const lower = p.text.toLowerCase();
            const matched = keywords.filter((kw) => lower.includes(kw));
            return { ...p, matchedKeywords: matched };
        })
        .filter((p) => p.matchedKeywords.length > 0);
}

async function scrollAndGather(page: Page, maxPosts: number): Promise<ScrapedPost[]> {
    const seenIds = new Set<string>();
    let aggregated: ScrapedPost[] = [];
    let idleRounds = 0;

    while (aggregated.length < maxPosts && idleRounds < 8) {
        const batch = await collectPosts(page);
        const before = aggregated.length;

        for (const post of batch) {
            const key = post.postId || `${post.text.slice(0, 80)}-${post.permalink ?? ''}`;
            if (!seenIds.has(key)) {
                seenIds.add(key);
                aggregated.push(post);
            }
        }

        if (aggregated.length === before) {
            idleRounds += 1;
        } else {
            idleRounds = 0;
        }

        await page.evaluate(() => window.scrollBy(0, window.innerHeight * 0.9));
        await page.waitForTimeout(1500 + Math.floor(Math.random() * 800));
    }

    return aggregated.slice(0, maxPosts);
}

async function main() {
    const storagePath = resolve(argv.storage);
    if (!existsSync(storagePath)) {
        console.error(`Storage state not found at ${storagePath}. Run: npm run login -- --group "${argv.group}"`);
        process.exit(1);
    }

    const browser = await chromium.launch({ headless: argv.headless });
    const context = await browser.newContext({ storageState: storagePath, viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();

    try {
        await page.goto(argv.group, { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(2000);
        await assertAuthenticated(context, page);

        const posts = await scrollAndGather(page, argv.maxPosts);
        const filtered = filterByKeywords(posts, parseKeywords(argv.keywords));

        const outputJson = JSON.stringify(filtered, null, 2);
        if (argv.output) {
            const outPath = resolve(argv.output);
            writeFileSync(outPath, outputJson, 'utf-8');
            console.log(`Saved ${filtered.length} posts to ${outPath}`);
        } else {
            console.log(outputJson);
        }
    } finally {
        await context.close();
        await browser.close();
    }
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});

