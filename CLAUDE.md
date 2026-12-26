# Holy Market

This file is read at the start of every Claude Code session. Keep it short.

## Token efficiency rules

Goal: minimise unnecessary token use, API cost and context without compromising code quality.

**Before every action, ask: is this necessary to complete the user's request? If not, don't do it.**

1. **Model selection:** Haiku for simple tasks and quick questions. Sonnet for everyday coding, debugging and implementation. Opus only for complex reasoning, architecture and difficult problems.
2. **Context:** Don't scan the entire project unnecessarily; inspect only files relevant to the current task. Don't read generated folders (`node_modules`, `dist`, `build`). Don't reread files already understood. Use `/compact` when a conversation gets lengthy. Start a new conversation for an unrelated task.
3. **Coding:** Identify the relevant files before changing anything. Make targeted changes, not whole-file rewrites. Preserve existing functionality and architecture. Don't modify unrelated components. Avoid unnecessary refactoring or feature additions. Reuse existing components, functions and styles.
4. **Testing:** Run only tests relevant to the change. Don't run the full suite repeatedly, or rerun passing tests unless something changed. Report errors concisely.
5. **Communication:** Keep responses short and factual. No lengthy explanations of straightforward changes. Don't repeat what is established. Summarise what changed, which files were modified and any outstanding issues. Ask questions only when clarification is genuinely necessary.
6. **Documentation:** Keep the project guide below up to date. Update it when a significant architectural change occurs.
7. **Task management:** Break large tasks into small independent stages: understand the requirement, identify relevant files, implement, run targeted tests, report completion. Skip unnecessary planning or investigation for straightforward tasks.

Prioritise efficient execution, minimal context, targeted code changes and reliable results.

## Project guide

**Overview:** Holy Market, a directory of Christian businesses. The repo also holds copies of older projects. Everything is under `Documents/vAIb/`:

- `holy-market-next/`: **the current app**. Work here unless told otherwise. Live at holy-market-next.vercel.app.
- `mylobola/`, `OLDLOBOLA/`, `FOUNDIT/`: old copies. The current versions are the repos `my-lobola` and `FOUNDIT`.
- `quoter/`: QuoteRight ZA, a quoting tool (FastAPI and React). Not maintained here.

**Stack (`holy-market-next/`):** Next.js 16 (App Router), React 19, TypeScript, Tailwind 3, Firebase (Auth, Firestore, Storage), EmailJS, Framer Motion. Node 22.

**Key files (`holy-market-next/`)**
- `src/app/`: pages (home, add-business, auth, dashboard, community). `src/components/`: shared pieces.
- `src/lib/firebase.ts`, `src/lib/auth-context.tsx`: Firebase and sign-in.
- `firestore.rules`, `firebase-storage.rules`: access rules.
- `PROGRESS_SUMMARY.md`: features and status. `FIREBASE_*.md`: Firebase setup.

**Never read or search** `.next/`, any `src.backup.*` folder or the old projects above; they are most of the repo.

**Conventions:** Purple theme, bottom navigation on phones. Edit `src/`, never a `src.backup.*` copy.

**Build and deploy:** `cd Documents/vAIb/holy-market-next`, `npm install`, `npm run dev`, `npm run build`. No tests. The Vercel project `holy-market-next` is deployed by hand, not by a push.

**Settings:** `NEXT_PUBLIC_FIREBASE_*` in `.env.local`.

**Limitations:** Builds ignore TypeScript and lint errors, so run `npx tsc --noEmit` on what you change. This repository is public.
