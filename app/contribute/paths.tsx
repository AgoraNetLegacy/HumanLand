import {paths,type PathId} from "@/lib/contribution-paths";
import s from "./contribute.module.css";

export function SymbolMark({id}:{id:PathId}){
  return <svg className={s.symbol} data-path={id} width="44" height="44" viewBox="0 0 44 44" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {id==="evidence"?<><circle cx="19" cy="19" r="10"/><path d="m26 26 9 9M14 17h10m-10 4h6"/></>:
     id==="assumption"?<><path d="M9 28V14a4 4 0 0 1 4-4h18a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4H20l-7 5v-5h-1a3 3 0 0 1-3-2ZM18.5 17a3.6 3.6 0 1 1 5 3.3Q22 21 22 22.5M22 26v.1"/></>:
     <><path d="M17 9h10m-8 0v10L11 31q-1 3 2 3h18q3 0 2-3l-8-12V9M15 25h14"/><circle cx="23" cy="29" r="1"/></>}
  </svg>;
}

export function ContributionPaths(){
  return <section className={s.paths} aria-labelledby="find-contribution">
    <div className={s.head}><h2 id="find-contribution">Find a useful contribution</h2><a href="/contribute?view=feedback">Sources &amp; objections →</a></div>
    <div className={s.grid}>{paths.map(p=><a key={p.id} href={"/contribute?view="+p.id} className={s.path}>
      <SymbolMark id={p.id}/>
      <div><strong>{p.name} <span aria-hidden="true">↗</span></strong><p>{p.prompt}</p></div>
    </a>)}</div>
  </section>;
}
