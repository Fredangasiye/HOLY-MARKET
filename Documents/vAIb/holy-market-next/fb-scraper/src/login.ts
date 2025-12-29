import 'dotenv/config';
import { chromium, BrowserContext } from 'playwright';
import yargs from 'yargs/yargs';
import { hideBin } from 'yargs/helpers';
import { existsSync } from 'fs';
import readline from 'readline';
import { resolve } from 'path';

type Args = {
    group: string;
    storage: string;
};

const argv = yargs(hideBin(process.argv))
    .option('group', {
        type: 'string',
        describe: 'Facebook group URL to open after login',
        demandOption: true,
    })
    .option('storage', {
        type: 'string',
        default: process.env.STORAGE_STATE || 'storage-state.json',
        describe: 'Path to storage state JSON to persist session',
    })
    .help()
    .parseSync() as Args;

async function isLoggedIn(context: BrowserContext): Promise<boolean> {
    const cookies = await context.cookies();
    return cookies.some((c) => c.name === 'c_user' && c.domain.includes('facebook'));
}

async function promptInput(question: string, { mask = false } = {}): Promise<string> {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    return await new Promise((resolve) => {
        if (!mask) {
            rl.question(question, (answer) => {
                rl.close();
                resolve(answer);
            });
        } else {
            const stdout = (rl as any).stdout as NodeJS.WriteStream;
            const write = stdout.write.bind(stdout);
            (rl as any).stdoutMuted = true;
            stdout.write = (str: string) => {
                if ((rl as any).stdoutMuted) return true;
                return write(str);
            };
            rl.question(question, (answer) => {
                (rl as any).stdoutMuted = false;
                stdout.write = write;
                rl.output.write('\n');
                rl.close();
                resolve(answer);
            });
        }
    });
}

async function ensureLoggedIn(context: BrowserContext, groupUrl: string): Promise<void> {
    const page = await context.newPage();
    await page.goto(groupUrl, { waitUntil: 'domcontentloaded' });

    const isLoginFormVisible = await page.locator('input[name="email"], input[name="pass"]').first().isVisible().catch(() => false);

    if (isLoginFormVisible) {
        const email = process.env.FB_EMAIL || (await promptInput('Facebook Email: '));
        const password = process.env.FB_PASSWORD || (await promptInput('Facebook Password: ', { mask: true }));

        if (email && password) {
            await page.fill('input[name="email"]', email);
            await page.fill('input[name="pass"]', password);
            await Promise.all([
                page.click('button[name="login"], input[name="login"]'),
                page.waitForLoadState('domcontentloaded'),
            ]);
        } else {
            console.log('Login form detected. Please complete login manually in the opened browser...');
            // Give the user time to login manually, including MFA
            await page.waitForTimeout(30_000);
        }
    }

    // Poll for c_user cookie which indicates an authenticated session
    const start = Date.now();
    while (!(await isLoggedIn(context)) && Date.now() - start < 60_000) {
        await page.waitForTimeout(1500);
    }

    if (!(await isLoggedIn(context))) {
        throw new Error('Still not logged in after waiting. Please complete login/MFA and try again.');
    }
}

async function main() {
    const storagePath = resolve(argv.storage);

    const browser = await chromium.launch({ headless: false, slowMo: 50 });
    const context = await browser.newContext({
        storageState: existsSync(storagePath) ? storagePath : undefined,
        viewport: { width: 1280, height: 900 },
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36',
    });

    try {
        await ensureLoggedIn(context, argv.group);
        await context.storageState({ path: storagePath });
        console.log(`Saved session to ${storagePath}`);
    } finally {
        await context.close();
        await browser.close();
    }
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});

