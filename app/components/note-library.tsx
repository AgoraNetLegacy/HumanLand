"use client";

import {createContext,useContext,type ReactNode} from "react";
import type {Material} from "../../lib/issues/research";

const Notes=createContext<readonly Material[]>([]);
export function NoteLibrary({editions,children}:{editions:readonly Material[];children:ReactNode}){
  return <Notes.Provider value={editions}>{children}</Notes.Provider>;
}
export function useNoteLibrary(){
  return useContext(Notes);
}
