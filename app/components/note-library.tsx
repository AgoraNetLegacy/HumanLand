"use client";

import {createContext,useContext,type ReactNode} from "react";
import type {WorkshopEdition} from "../../lib/issues/edition";

const Notes=createContext<readonly WorkshopEdition[]>([]);
type Snapshot={editions:readonly WorkshopEdition[];unavailable:readonly string[]};
export function NoteLibrary({snapshot,children}:{snapshot?:Snapshot;children:ReactNode}){
  return <Notes.Provider value={snapshot?.editions??[]}>
    {snapshot && snapshot.unavailable.length>0 && <p role="status">
      Public updates unavailable for {snapshot.unavailable.join(", ")}. Only bundled editions of these issues can be checked. Preserve your draft before reloading.
    </p>}
    {children}
  </Notes.Provider>;
}
export function useNoteLibrary(){
  return useContext(Notes);
}
