import { examples } from "./circle-topics.mjs";

export const avatars=["Initial","Sprout","Summit","Sunrise","Tide","Blossom"];
export const emptyProfile={
  avatar:"Initial",bio:"",interests:[] as string[],
  shareAvatar:false,shareBio:false,shareInterests:false
};
export type ProfileFields=typeof emptyProfile;
export type OwnProfile=ProfileFields & {revision:string|null};

// Used for the live preview and for the only profile projection sent to peers.
// Handles are already part of a posted question. Everything else is opt-in.
export function boardProfile(p:ProfileFields|null) {
  if(!p) return {};
  return {
    ...(p.shareAvatar && p.avatar!=="Initial"?{avatar:p.avatar}:{}),
    ...(p.shareBio && p.bio.trim()?{bio:p.bio.trim()}:{}),
    ...(p.shareInterests && p.interests.length?{interests:p.interests}:{})
  };
}

// Only named fictional examples can be carried through signed-out pages.
// Never accept a destination URL or a private board entry.
export function returnCircle(id:unknown) {
  return examples.find(c=>c.id===id);
}
