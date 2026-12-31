"use client";
import {createContext,useContext,useEffect,useState,type ReactNode} from "react";
import {valueIds,values,valueNames,valueHash,readValueHash,type ValueId} from "@/lib/values";
import s from "./values.module.css";

const Selection=createContext<{selected:ValueId[];clear:()=>void}>({selected:[],clear:()=>{}});
export function useValues(){return useContext(Selection)}

// The geometry follows the seven circles in public/flower-of-life.svg.
// Labels sit in the outer lobes, leaving the central intersection for Unity.
const points:Record<ValueId,[number,number]>={
  compassion:[-.5,-.8660254],justice:[.5,-.8660254],freedom:[1,0],
  unity:[0,0],harmony:[-1,0],hope:[-.5,.8660254],progress:[.5,.8660254]
};

function Seed({selected,toggle}:{selected:ValueId[];toggle:(id:ValueId)=>void}){
  const [preview,setPreview]=useState<ValueId>();
  // In an overlap use the closest centre. The labelled buttons remain the
  // keyboard and screen-reader controls for exactly the same seven choices.
  function nearest(event:React.MouseEvent<SVGSVGElement>){
    const rect=event.currentTarget.getBoundingClientRect();
    const x=(event.clientX-rect.left)*100/rect.width-50;
    const y=(event.clientY-rect.top)*100/rect.height-50;
    let best:ValueId|undefined;
    let distance=23;
    for(const id of valueIds){
      const [cx,cy]=points[id];
      const d=Math.hypot(x-23*cx,y-23*cy);
      if(d<=distance){best=id;distance=d}
    }
    return best;
  }
  return <div className={s.seed} role="group" aria-label="Explore by value">
    <svg viewBox="0 0 100 100" aria-hidden="true"
      onMouseMove={e=>setPreview(nearest(e))} onMouseLeave={()=>setPreview(undefined)}
      onClick={e=>{const id=nearest(e);if(id)toggle(id)}}>
      {valueIds.map(id=>{
        const [x,y]=points[id];
        const active=selected.includes(id);
        return <circle key={id} cx={50+23*x} cy={50+23*y} r="23"
          fill={active?"#509d76":preview===id?"#89b99f":"#eaf5e9"} fillOpacity={active ? 0.36 : 0.25}
          stroke={active||id===preview?"#15553f":"#79a58e"} strokeWidth={active ? 0.85 : 0.45}/>;
      })}
    </svg>
    {valueIds.map(id=>{
      const [x,y]=points[id];
      return <button type="button" key={id} className={s.petal}
        style={{left:(50+33*x)+"%",top:(Math.round((50+33*y)*100)/100)+"%"}}
        aria-pressed={selected.includes(id)}
        onFocus={()=>setPreview(id)} onBlur={()=>setPreview(undefined)}
        onPointerEnter={()=>setPreview(id)} onPointerLeave={()=>setPreview(undefined)}
        onClick={()=>toggle(id)}>{values[id].name}</button>;
    })}
  </div>;
}

type Surface="circles"|"challenges"|"explore";
const summary:Record<Surface,string>={
  circles:"Find communities that share a concern. Join a community to ask a question or take one into a private workshop.",
  challenges:"See related questions across categories, practice investigations and the case archive. Search within each collection below.",
  explore:"Find practice questions, cases and communities connected by a value. Your saved topics and private activity stay separate."
};

export function ValueBrowser({surface,children,beforeValues}:{surface:Surface;children:ReactNode;beforeValues?:ReactNode}){
  const [selected,setSelected]=useState<ValueId[]>([]);
  const [ready,setReady]=useState(false);
  useEffect(()=>{
    // Explicit cross-page links carry only public value IDs in the fragment.
    // No storage, member preference, server query or inference from activity.
    function read(){
      if(location.hash.startsWith("#values=")){
        const ids=readValueHash(location.hash);
        setSelected(ids);
        if(ids.length)document.getElementById("values")?.scrollIntoView({block:"start"});
      }
    }
    read();
    setReady(true);
    window.addEventListener("hashchange",read);
    return ()=>window.removeEventListener("hashchange",read);
  },[]);
  function change(next:ValueId[]){
    setSelected(next);
    if(location.hash.startsWith("#values=")){
      history.replaceState(history.state,"",location.pathname+location.search+valueHash(next));
    }
  }
  function toggle(id:ValueId){
    change(selected.includes(id)?selected.filter(v=>v!==id):[...selected,id]);
  }
  const clear=()=>change([]);
  const hash=valueHash(selected);
  return <Selection.Provider value={{selected,clear}}>
    {beforeValues}
    <section className={s.panel} id="values" data-ready={ready} aria-labelledby="value-title">
      <Seed selected={selected} toggle={toggle}/>
      <div className={s.intro}>
        <span className={s.eyebrow}>Seven foundational Circles</span>
        <div aria-live="polite" aria-atomic="true">
          <h2 id="value-title">{selected.length?valueNames(selected):"What matters to you?"}</h2>
          {selected.length===1&&<p className={s.question}>{values[selected[0]].question}</p>}
          {selected.length>1&&<p>Showing matches for any selected value. Each result appears once.</p>}
        </div>
        <p>{summary[surface]}</p>
        <p className={s.hint}>Choose one or more circles. Select again to remove. Your choices here stay off your profile.</p>
        <div className={s.actions}>
          {beforeValues&&selected.length>0&&<a href="#topics">See matching questions ↑</a>}
          {selected.length>0&&<button type="button" onClick={clear}>Clear values</button>}
          {surface!=="challenges"&&<a href={"/challenges"+hash}>Explore challenges →</a>}
          {surface!=="circles"&&<a href={"/circles"+hash}>Find communities →</a>}
        </div>
      </div>
    </section>
    {children}
  </Selection.Provider>;
}
