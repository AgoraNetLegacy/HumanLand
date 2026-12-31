# Provenance

The project implements the HumanLand v1.1 plan and is informed by AgoraNet v3 at commit `a724100ebd9da3d43f14b5986538f5b0b37426ba`.

The Chamber questions and framing history follow the design in `lib/chambers.ts`. Source URL validation follows the approach in `lib/discussions.ts`. Transactional turn consumption was implemented for this project using the single-use principle demonstrated by `lib/gate.ts` and `lib/polls.ts`. The seven phase names adapt the first-principles plan and the lenses in `lib/canon.ts`.

Source: https://github.com/AgoraNetLegacy/agoranetv3-platform/tree/a724100ebd9da3d43f14b5986538f5b0b37426ba

AgoraNet is AGPL-3.0-only. The license text is included. The AgoraNet names and visual marks are not reused.

The [v2 source review](HumanLand-Implementation-Plan-v2.md#agoranet-v3-code-review-and-reuse-decisions) traces Circles to AgoraNet's purpose, membership, discovery and private save behaviours. HumanLand implements these interactions in its own lab schema and UI, with new illustrations, a question board and no financial or dual-identity dependencies.
