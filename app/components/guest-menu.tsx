"use client";

import {useState} from "react";
import s from "./wayfinding.module.css";

export default function GuestMenu(){
  const [open,setOpen]=useState(false);
  return <button type="button" className={s.menu} aria-expanded={open}
    aria-controls="main-links lab-links" onClick={()=>setOpen(!open)}>
    Menu <span aria-hidden="true">{open?"−":"+"}</span>
  </button>;
}
