import 'dotenv/config';
import { spawn } from 'child_process';
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { resolve } from 'path';
import { sendEmail } from './notifier';

type ScrapedPost = {
    postId: string | null;
    author: string | null;
    timestamp: string | null;
    permalink: string | null;
    text: string;
    matchedKeywords: string[];
};

function runScraper(args: string[]): Promise<ScrapedPost[]> {
    return new Promise((resolvePromise, reject) => {
        const proc = spawn('npm', ['run', 'scrape', '--', ...args], { shell: true });
        let out = '';
        let err = '';
        proc.stdout.on('data', (d) => (out += d.toString()));
        proc.stderr.on('data', (d) => (err += d.toString()));
        proc.on('close', (code) => {
            if (code !== 0) return reject(new Error(err || `scrape exited with code ${code}`));
            try {
                // If output redirected to file, read it; otherwise parse stdout
                const outArgIdx = args.findIndex((a) => a === '--output');
                if (outArgIdx !== -1 && args[outArgIdx + 1]) {
                    const outPath = resolve(args[outArgIdx + 1]);
                    const fileJson = readFileSync(outPath, 'utf-8');
                    return resolvePromise(JSON.parse(fileJson));
                }
                const jsonStart = out.indexOf('[');
                const parsed = JSON.parse(out.slice(jsonStart));
                resolvePromise(parsed);
            } catch (e) {
                reject(e);
            }
        });
    });
}

function loadSeen(path: string): Set<string> {
    if (!existsSync(path)) return new Set();
    const raw = readFileSync(path, 'utf-8');
    try {
        const arr: string[] = JSON.parse(raw);
        return new Set(arr);
    } catch {
        return new Set();
    }
}

function saveSeen(path: string, seen: Set<string>): void {
    writeFileSync(path, JSON.stringify(Array.from(seen), null, 2));
}

function renderEmail(posts: ScrapedPost[]): string {
    const items = posts
        .map((p) => {
            const link = p.permalink || '#';
            const title = (p.author ? `${p.author}: ` : '') + (p.text.slice(0, 120).replace(/\n+/g, ' ') || 'New post');
            return `<li><a href="${link}">${title}</a><br/><small>Matched: ${p.matchedKeywords.join(', ')}</small></li>`;
        })
        .join('');
    return `<h3>New Facebook Group Matches</h3><ul>${items}</ul>`;
}

async function main() {
    const group = process.env.GROUP_URL || 'https://www.facebook.com/share/g/16pJBUw9Mi/?mibextid=wwXIfr';
    const keywords = process.env.KEYWORDS || 'branding,graphic,design';
    const pollMinutes = Number(process.env.POLL_MINUTES || 30);
    const toEmail = process.env.NOTIFY_EMAIL || process.env.FB_EMAIL || '';
    const seenPath = resolve(process.env.SEEN_PATH || 'seen.json');

    if (!toEmail) {
        throw new Error('NOTIFY_EMAIL or FB_EMAIL must be set to send alerts.');
    }

    const seen = loadSeen(seenPath);

    async function tick() {
        try {
            const args = ['--group', group, '--keywords', keywords, '--maxPosts', '200'];
            const posts = await runScraper(args);
            const newOnes = posts.filter((p) => {
                const key = p.postId || p.permalink || p.text.slice(0, 100);
                return key && !seen.has(key);
            });

            if (newOnes.length > 0) {
                newOnes.forEach((p) => {
                    const key = p.postId || p.permalink || p.text.slice(0, 100);
                    if (key) seen.add(key);
                });
                saveSeen(seenPath, seen);
                await sendEmail(toEmail, {
                    subject: `[FB Group] ${newOnes.length} new matches for ${keywords}`,
                    html: renderEmail(newOnes),
                });
                console.log(`Sent email for ${newOnes.length} new posts.`);
            } else {
                console.log('No new matching posts.');
            }
        } catch (e) {
            console.error('Scheduler tick error:', e instanceof Error ? e.message : e);
        }
    }

    console.log(`Starting scheduler: every ${pollMinutes} minutes for keywords: ${keywords}`);
    await tick();
    setInterval(tick, pollMinutes * 60 * 1000);
}

main().catch((e) => {
    console.error(e);
    process.exit(1);
});

