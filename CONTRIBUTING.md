# Contributing to Consul

Thanks for your interest in improving Consul!

## Setup

```bash
git clone https://github.com/creova-gif/consul.git
cd consul
npm install
```

Requires Node.js 18+ and npm 9+.

## Before you open a pull request

1. Branch from `master` with a descriptive name, e.g. `fix/vault-signature-check`.
2. Run the tests: `npm test`.
3. Make sure both apps build: `npm run build`.
4. Add or update tests in `apps/api/src/__tests__` for behaviour you change.
5. Never commit secrets or `.env` files; use `.env.example` for new variables.
6. Describe what changed, why, and how you tested it.

## Reporting bugs and security issues

- Bugs and feature requests: open a GitHub issue with steps to reproduce.
- Security issues: email creativeinnovationspace@gmail.com instead of filing a public issue.

## Code of Conduct

This project follows the [Contributor Covenant](CODE_OF_CONDUCT.md).
