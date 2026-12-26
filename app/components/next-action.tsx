import s from "./wayfinding.module.css";

export function NextAction({title,description,href,label}:{
  title:string;description:string;href:string;label:string;
}){
  return <section className={s.action} aria-label="Your next step">
    <div><small>Your next step</small><h2>{title}</h2><p>{description}</p></div>
    <a href={href}>{label} <span aria-hidden="true">{href.startsWith("#")?"↓":"→"}</span></a>
  </section>;
}
