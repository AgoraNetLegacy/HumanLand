# What happens after a project misses its target?

A fictional committee agreed to publish a register within five days. It took eight. A participant predicted seven days. These three numbers answer separate questions.

| Record | What it tells a reader |
| --- | --- |
| Project plan | The committee set a five-day limit. |
| Private forecast | One participant expected publication within seven days. Only that participant sees the forecast in the workspace. |
| Published result | The committee reported eight days and missed the target. |
| Institutional response | The workshop recommends revising the process, assigns the records office to follow up and chooses a date to check again. |

A response is a workshop decision about a reported result. HumanLand cannot verify an institution's authority or whether it carried out the decision. Assigning a role sends no message to that institution.

## Try the fictional exercise

Start the updated demo with `npm run demo`. Use fictional, public-safe text. In [Projects](http://localhost:3000/projects), open a workshop with a published finding.

1. Prepare a plan to publish the register with a target of **At most 5** days. Describe the responsible institution, its authority and the safeguards. Each member reviews the plan. The facilitator publishes it after everyone approves.
2. Report eight days, explain the evidence and repeat the approval and publication process for the result.
3. In the result workspace, read **Target missed**. The facilitator can propose retaining the rule, revising it, repeating the test or stopping the approach. Select **Revise the rule**, explain how a second clerk could reduce delays, give **Records office** as the follow-up owner and choose a future review date. Explicitly choose whether to keep the workshop closed or recommend a phase to reopen.
4. Choose **Prepare response**. Each workshop member can approve or decline the exact response. Test a replacement to see approvals reset. Check the public project history while the proposal is private.
5. After every active reviewer approves and all workshop members are still active, the facilitator can select **Publish response**. Open public history to see the decision alongside its result. The response has its own approvals, separate from the result.
6. If the recommendation was **Reopen · Evaluate**, the facilitator can now expand **Reopen the recommended phase** and confirm. This changes the workshop. Only use a fictional exercise where you intend to reopen the discussion.

## What changes on reopening

Publishing the recommendation leaves the workshop alone. Confirmation uses the existing workshop rules. It requires an approved phase and respects protected turns. It supersedes reviews from that phase onward, starts a fresh discussion round, marks affected findings historical, supersedes pending publication previews and closes project introductions. The original response remains with its result.

## Record boundaries

- A response belongs to the exact published result or corrected result. A plan with no observed value cannot have a response. A later edition does not inherit the previous decision.
- The follow-up date must still be in the future in UTC when the response is published. The date and owner are commitments recorded in the project. This version does not send reminders or check completion.
- Replacing or discarding a private response removes its approvals. Publishing a newer project version also retires the previous result's unpublished response. A changed or reopened source blocks publication against the old finding.
- Public history contains the approved decision, reason, follow-up role, review date, recommendation and publication timestamp. It omits individual approvals, account identifiers, private forecast details and the internal reopening timestamp. Readers should check free text for identifying details before approving it.

[Private forecasts](PROJECT-FORECASTS.md) · [Project workflow](../lib/institution-projects.ts) · [Database tests](../tests/project-forecast.test.ts) · [Browser exercise](../scripts/test-passkey-browser.mjs)
