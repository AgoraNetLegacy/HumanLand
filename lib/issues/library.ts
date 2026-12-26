import {catalogue} from "./catalogue";
import {checkRelease,preview} from "./edition";
import releases from "./releases.json";
import {editionAt} from "./reading";

checkRelease(catalogue,releases);
export const library=catalogue;

export function findIssue(id:unknown){
  return library.find(item=>item.id===id);
}

export function issueDocument(id:unknown,version:unknown,items:typeof library=library){
  const issue=items.find(i=>i.id===id);
  if(!issue||version===undefined)return;
  const edition=editionAt(issue,version);
  return edition&&preview(issue)[edition.version-1];
}

// Accept only a known catalogue ID and an exact edition. Never accept free
// text or look up a private discussion based on these parameters.
export function issueTemplate(id:unknown,version:unknown,items:typeof library=library){
  const item=issueDocument(id,version,items)?.record;
  if(!item)return;
  return {title:item.title,question:item.next,issue:{id:item.id,version:item.version}};
}
