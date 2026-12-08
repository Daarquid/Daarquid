# DECISIONS

- **Cloud build environment.** The work runs in a Claude Code cloud container, not on the user's laptop. Node 22 + git are preinstalled; Part 1 step 1 (install Node/git) is not needed.
- **Repository.** Using the GitHub repo already connected to this session (`Daarquid/Daarquid`, branch `claude/confident-cori-aj01yu`) instead of creating a new private repo. Note: this repo is currently **public**; hackathon judges usually need a public repo anyway. Secrets never go in git.
- **Next.js 16** (latest from create-next-app), Tailwind v4, `src/` dir.
