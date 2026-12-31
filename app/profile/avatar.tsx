import styles from "./member.module.css";

export function Avatar({name,handle,size=54}:{name?:string;handle:string;size?:number}) {
  const colors:Record<string,[string,string]>={
    Sprout:["#d9ebc8","#276047"],Summit:["#dde3fb","#505786"],
    Sunrise:["#ffe2be","#ad4e32"],Tide:["#cdeae8","#276668"],Blossom:["#f5dce4","#974858"]
  };
  const [paper,ink]=colors[name||""]||["#e1eee7","#24513f"];
  return <svg width={size} height={size} viewBox="0 0 60 60" aria-hidden="true" className={styles.avatar}>
    <circle cx="30" cy="30" r="30" fill={paper}/>
    <g fill={ink}>
      {name==="Sprout"?<><path d="M30 38C17 39 12 31 11 21Q30 21 30 38M30 31C44 31 48 22 49 13Q30 13 30 31"/>
        <path d="M30 47V27" stroke={ink} strokeWidth="3"/></>:
      name==="Summit"?<><path d="M6 42 25 12 37 32 43 23 54 42Z"/><path fill="white" d="M18 26 25 15 32 27 25 23Z"/></>:
      name==="Sunrise"?<><path d="M14 34a16 16 0 0 1 32 0"/><path d="M11 38h38m-31 5h24m-17 5h10" stroke={ink} strokeWidth="2.5" strokeLinecap="round"/></>:
      name==="Tide"?[20,30,40].map(y=><path key={y} d={"M11 "+y+"q5 -6 12 0t13 0t13 0"} fill="none" stroke={ink} strokeWidth="3.5" strokeLinecap="round"/>):
      name==="Blossom"?<>{[0,60,120,180,240,300].map(a=><ellipse key={a} cx="30" cy="19" rx="6" ry="10" transform={"rotate("+a+" 30 30)"}/>)}<circle fill={paper} cx="30" cy="30" r="6"/></>:
      <text x="30" y="40" textAnchor="middle" fontSize="28" fontWeight="700">{handle[0]?.toUpperCase()}</text>}
    </g>
  </svg>;
}

export function Identity({handle,avatar,bio,interests}:{handle:string;avatar?:string;bio?:string;interests?:string[]}) {
  return <div className={styles.identity}>
    <Avatar name={avatar} handle={handle} size={42}/>
    <div><strong>{handle}</strong>{bio&&<p>{bio}</p>}
      {interests?.length?<div className={styles.tags}>{interests.map(t=><span key={t}>{t}</span>)}</div>:null}
    </div>
  </div>;
}
