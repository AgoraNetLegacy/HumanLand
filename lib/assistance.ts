// Claims made by the participant about their own contribution. Research note
// selections have separate labels and do not set these values.
export const assistanceLabels={
  UNDECLARED:"Assistance unspecified",
  OWN:"Written without AI assistance",
  AI_EDIT:"AI helped with wording",
  AI_IDEAS:"AI helped with research or ideas",
  AI_BOTH:"AI helped with ideas and wording"
} as const;
export type Assistance=keyof typeof assistanceLabels;
export function isAssistance(value:unknown):value is Assistance{
  return typeof value==="string"&&Object.hasOwn(assistanceLabels,value);
}
export function disclosure(value:unknown){
  return isAssistance(value)&&value!=="UNDECLARED"?"Author reports · "+assistanceLabels[value]:assistanceLabels.UNDECLARED;
}
