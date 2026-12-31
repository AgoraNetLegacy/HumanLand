# From an idea to a project

26 December 2026 · Local preview · Fictional accounts and data

## Choose a path

- **On your own** — From Demo & research, open the guided workshop. Switch between fictional roles to practice disagreement and review. This is a separate exercise. It does not advance your private workshop.
- **With others** — Start from My workshops, a question in Circles or **Prepare a workshop** in a World challenge. Invite participants and wait until their handles appear in the participant list. The first contribution closes invitations. A different participant must approve each proposed finding.
- **Returning** — Follow the turn or invitation on Explore. A private workshop link opened while signed out keeps its selection in the original tab. Use the new tab to sign in, then return and reload the original. Never reload a memory-only draft. Use in-place sign-in if your session expires while writing.

## What people need at each step

| Moment | What to look for | How to tell it worked |
| --- | --- | --- |
| Discover a problem | Read the case, source and disagreement. | Preparing a workshop carries over the question without submitting anything. |
| Invite the group | Check the roster before writing. | An invitation alone grants no private access. The recipient has to accept. |
| Take a turn | Read the phase objective. Write one idea and submit. | Check for the recorded message. Cancelling verification should keep the draft. |
| Compare contributions | Opening responses ends initial turns and reveals ideas. | A single eligible idea is selected automatically. With multiple ideas the author chooses a target. |
| Challenge assumptions | Check the evidence, dissent and objections for each proposed finding. | The proposer cannot approve their own work. A protected turn or unresolved objection can delay progress. |
| Publish | Read the exact preview together. | Publication requires consent from everyone and a separate facilitator action. |
| Follow through | Open the project from the published finding. | A proposed change has a responsible party, a measure and a review date. |

## Regression coverage

- [Browser journey](../scripts/test-passkey-browser.mjs) exercises the guided tour, the issue handoff, multi-account workshops, publication, corrections and projects. This run uses the isolated legacy fixture. It cannot establish live provider behavior.
- [Participation browser test](../scripts/test-assurance-browser.mjs) uses the default policy and a virtual passkey. It covers progress, the invitation window, draft recovery, scheduled checks, the solo limit and vote confirmation.
- [Next-step tests](../tests/workshop-guidance.test.ts) check the suggested destinations for different roles, unavailable actions, review, publication and project follow-through. Guidance is informational. Server permissions still decide what is allowed.
- [Profile browser test](../scripts/test-profile-browser.mjs) checks registration, circle participation, selective sharing, recovery and navigation.

## Remaining evaluation

Observe first-time participants without coaching. Ask them to explain the goal of the current phase, invite a reviewer, find the evidence behind a conclusion and identify who can approve it. Record where they hesitate, what they expected and whether they could recover. Use fictional data and avoid recording credentials, private text or biometric prompts.

Before opening enrollment, complete the [live scheduled verification trial](ASSURANCE-TRIAL-2026-12-26.md) and independent security review. Browser automation cannot establish human authorship or replace testing with people.
