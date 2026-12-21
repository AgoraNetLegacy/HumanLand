# Dependency compatibility and audit notes

This project is a local prototype, not a production deployment. An npm dependency audit on 20 December 2026 identified advisories in the locked versions of Prisma configuration dependencies, Next's PostCSS dependency, and test tooling. The current lockfile uses updated versions; a zero-finding audit is a point-in-time dependency report, not a security audit of HumanLand.

The root `package.json` records two targeted overrides:

- `@prisma/config` uses `effect` 3.22.6 and `deepmerge-ts` 8.0.3. Prisma 6.19.3 pins earlier versions. The `deepmerge-ts` override crosses a major version boundary, so it must be treated as a compatibility risk, not as an upstream-supported Prisma dependency. Current tests cover Prisma configuration loading, schema validation, client generation and database migration, but cannot establish compatibility with every possible Prisma configuration. Remove the override only after adopting an upstream Prisma release that resolves the advisory and testing its migration requirements. Prisma issue: https://github.com/prisma/orm/issues/30052
- Next 15.5.31 uses `postcss` 8.5.35 in place of its pinned version. The production build and browser workflow are checked after the override; this does not cover every Next/PostCSS feature. Re-evaluate when upgrading Next.

The project requires Node 22.12 or later (or Node 24).

Vitest was upgraded to 4.1.12 and the unused direct `tsx` dependency removed. The separate Midnight experiment has its own lockfile and must be audited separately. Before enabling real-user access, update and review dependencies again, verify supported version combinations, and obtain independent security and operational review.
