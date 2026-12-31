import {contractActions} from "./contract-actions";
// The browser uses this list to prompt. The mutation independently enforces it.
const actions={
 workshop:["endorse","poll-create","poll-close","poll-extend","resolve","finish-demo","approve","reopen","consent","publish","moderation-review","moderation-appeal-decision"],
 project:[...contractActions,"approve","decline","publish","discard","response-approve","response-decline","response-publish","response-discard","response-reopen","dispute-forecast"]
};
export type DecisionArea=keyof typeof actions;
export function protectedDecision(area:DecisionArea,action:unknown):action is string{
 return typeof action==="string"&&actions[area].includes(action);
}
