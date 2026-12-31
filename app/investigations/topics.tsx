"use client";
import {useValues} from "@/app/components/value-browser";
import {QuestionCards} from "./question-cards";

export function Topics({full=false}:{full?:boolean}) {
  const {selected}=useValues();
  return <QuestionCards selected={selected} full={full}/>;
}
