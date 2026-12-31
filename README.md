# HumanLand

[![Checks](https://github.com/AgoraNetLegacy/HumanLand/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/AgoraNetLegacy/HumanLand/actions/workflows/ci.yml)
[![License: AGPL-3.0-only](https://img.shields.io/badge/license-AGPL--3.0--only-205a46)](LICENSE)

HumanLand is an open-source social platform for people to investigate public problems, compare evidence and develop proposals together. We’re building a public square where people can participate without disclosing their legal identity. AI can assist research. People make the decisions.

[Public preview](https://humanland.org/) · [Quick start](#quick-start) · [Architecture](docs/DEMO-GUIDE.md#architecture) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md)

## What’s available

| Build | Capabilities | Data and access |
| --- | --- | --- |
| [Public site](https://humanland.org/) | [Member demo](https://humanland.org/#/explore), 142 questions, practice workshops, tour and 12 investigations | Self-contained HTML. Fictional profile, contributions and practice votes stay in memory until reset, exit or reload. |
| [Local demo](#quick-start) | World Challenges, evidence reviews, workshops, proposals, simulations and correction history | Next.js, React and TypeScript with Prisma and PostgreSQL. Use fictional accounts and keep the server on localhost. |

The local demo uses passkeys and [participation checks](docs/PARTICIPATION-CHECKPOINTS.md) to help limit automation. These controls cannot establish who wrote a contribution or prove that every account represents a different human. See [current limitations](docs/REVIEW-STATUS.md) and [pilot criteria](docs/PILOT.md).

## Quick start

Install Git, Node.js 24 and npm. Run as a regular user. The demo includes PostgreSQL on [supported systems](docs/DEMO-GUIDE.md#start-the-local-demonstration).

```sh
git clone https://github.com/AgoraNetLegacy/HumanLand.git
cd HumanLand
npm ci
npm run doctor
npm run demo
```

Once the terminal displays **HumanLand is ready**, open [the landing page](http://localhost:3000/welcome) or go straight to [Explore](http://localhost:3000/). The local account flow uses a passkey. Browsing requires no sign-in, API keys or AI service.

Stop the demo with Ctrl+C. The database persists in `.data/`. If startup fails, check ports 3000 and 55432 with `npm run doctor` before restarting. [Setup and Docker instructions](docs/DEMO-GUIDE.md#start-the-local-demonstration)

### Build the public site

After `npm ci`, run `npm run build:explore` and open `explore-dist/index.html` in a browser with JavaScript enabled. No database or server is required. Only `explore-dist/` is published. See [deployment, verification and rollback](docs/EXPLORE-PREVIEW.md).

## Repository map

| Path | Responsibility |
| --- | --- |
| [app/](app/) | Next.js routes, React components and [API handlers](app/api/) |
| [app/welcome/](app/welcome/) | Landing page shared by the public site and local demo |
| [lib/](lib/) | Domain logic, including [investigations](lib/investigations/), [evidence editions](lib/issues/) and [participation policy](lib/participation-checkpoints.ts) |
| [prisma/](prisma/) | Database schema, migrations and fictional seed data |
| [scripts/](scripts/) | Demo launcher, [static build](scripts/build-explore.mjs), browser checks and recovery tools |
| [tests/](tests/) | Vitest unit and integration tests |
| [docs/](docs/) | [Feature walkthroughs](docs/FEATURES.md), [technical reference](docs/DEMO-GUIDE.md), [roadmap](docs/HumanLand-Master-Roadmap.md) and [knowledge registry](docs/corpus/REGISTRY.md) |

## Tests

Stop the demo first. Use the isolated suite for local testing. It starts a temporary PostgreSQL database. **Direct `npm test` and `npm run check` can clear test data.** Keep them away from shared and personal databases.

```sh
npm run db:generate
npm run typecheck
npm run test:isolated
node scripts/test-upgrade.mjs
npm run build
node scripts/test-production-guard.mjs
```

For the public site, set `HUMANLAND_BROWSER_TEST_CHROMIUM` to the absolute path of a Chrome or Chromium executable, then run the offline browser checks.

```sh
npm run build:explore
node scripts/test-explore-preview.mjs
node scripts/test-member-demo.mjs --public
```

[GitHub Actions](.github/workflows/ci.yml) runs on pull requests and pushes to `main`. The required `test` check depends on both `explore-reader` and `platform-tests`.

## Try the case

Trace a correction through the system with the [fictional Water case](docs/FEATURES.md#try-the-case). Compare [editions 5 and 6](http://localhost:3000/challenges/HL-WATER-0001?edition=6&compare=5#comparison) against the [source catalogue](lib/issues/catalogue.ts). Run `npm run test:water-note` to check the example.

## Review and contribute

Start with the [contributor guide](CONTRIBUTING.md). Branch from `main` and submit a focused pull request with reproduction steps and test results. For interface changes, include keyboard and narrow-screen checks. Keep personal data, secrets and database files out of commits.

Report vulnerabilities privately using the [security policy](SECURITY.md). For project goals and open work, see the [founding charter](docs/FOUNDING-CHARTER.md) and [delivery plan](docs/DELIVERY.md).

## License

[GNU Affero General Public License v3.0 only](LICENSE) (`AGPL-3.0-only`).
