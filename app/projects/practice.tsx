"use client";
import {useState} from "react";
import {meetsTarget} from "@/lib/project-fields";
import s from "./projects.module.css";

export function Practice(){
  const [homes,setHomes]=useState(72);
  const met=meetsTarget("MIN","90",String(homes));
  return <div className={s.practice}>
    <small>Try a different outcome</small>
    <label htmlFor="homes">Homes within a 10-minute walk</label>
    <div className={s.score}><strong>{homes}</strong> / 100 homes</div>
    <input id="homes" type="range" min="0" max="100" value={homes} onChange={e=>setHomes(Number(e.target.value))}/>
    <div className={s.scale}><span>0</span><span>Target ≥ 90</span><span>100</span></div>
    <p role="status">{met?"Target met":`Target missed by ${90-homes} homes`}</p>
    <button type="button" onClick={()=>setHomes(72)}>Reset to 72 homes</button>
    <p>This simulation stays in your browser. The fictional record stays the same.</p>
  </div>;
}
