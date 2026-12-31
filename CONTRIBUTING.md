# Contributing to Finki

Thanks for helping improve Finki, a community fork based on Terraink. Finki is independently branded and is not the upstream project's official service.

## Setup

```bash
bun install
bun run dev
```

Optional environment variables are listed in [`.env.example`](./.env.example). Keep secrets out of commits.

## Contribution flow

- Branch from Finki's active development branch and open pull requests against the Finki repository.
- Keep changes focused and follow the architecture in [`agent.md`](./agent.md).
- Run `bun install` and `bun run build` before submitting.
- Include screenshots or a short demo for visible UI changes when available.
- Describe the change, its purpose, and any known limitations in the pull request.
- Preserve upstream license and copyright notices.

## Commit messages

Use the emoji-style Conventional Commits format described in [`.vscode/commit-instructions.md`](./.vscode/commit-instructions.md).

## Upstream contribution documents

[`CLA.md`](./CLA.md) describes the agreement for contributions submitted to the original Terraink project. It is retained for upstream reference and is not a Finki contribution form. [`TRADEMARK.md`](./TRADEMARK.md) describes the upstream project's trademark policy; do not use Terraink's name or visual assets as Finki branding.
