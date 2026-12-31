import {circleValues,valueNames} from "@/lib/values";
import styles from "./circles.module.css";

const tones:Record<string,string[]>={
  Water:["#d8efea","#98cbbc","#589a91","#246760"],
  Housing:["#ffead6","#efbd96","#ca8062","#884f42"],
  Governance:["#e2e6fa","#b8bbde","#888ebc","#505784"],
  Health:["#fde3e4","#ecafb4","#c37387","#863e55"],
  Energy:["#fff0c2","#ecc472","#c58b38","#865e31"],
  Education:["#deedd2","#b2ce97","#7caa80","#395f4d"]
};

export function Landscape({topic}:{topic:string}) {
  const [sky,hill,mid,ink]=tones[topic]||tones.Education;
  return <svg className={styles.scene} viewBox="0 0 360 104" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="360" height="104" fill={sky}/>
    <circle cx="262" cy="39" r="25" fill="#fff9e6"/>
    <path fill={hill} d="M0 57 Q48 22 110 54 T222 52 T360 48V104H0Z"/>
    <path fill={mid} d="M0 85 Q95 52 174 76 T360 64V104H0Z"/>
    {topic==="Water" ? <>
      <path fill={mid} d="M0 78 84 19 139 65 187 33 270 80Z"/>
      <path fill="#f8fff4" d="M58 37 84 19 113 43 84 31 77 38 74 33Z"/>
      <path fill={ink} d="M0 52 35 57 126 80H0ZM360 55 225 80H360Z"/>
      <path stroke={sky} strokeWidth="2" strokeLinecap="round" d="M90 86h54m-9 8h48m49-9h13m-62 2h24"/>
    </> : topic==="Governance" ? <g fill={ink}>
      <path d="M145 50a35 34 0 0 1 70 0V51H145ZM178 10h4v12h-4ZM117 60l63-22 63 22v4H117ZM115 96h130v9H115ZM124 90h112v6H124Z"/>
      <path fill={hill} d="M125 59l55-18 55 18z"/>
      {[132,150,168,186,204,222].map(x=><rect key={x} x={x} y="64" width="7" height="27"/>)}
    </g> : topic==="Energy" ? <g fill={ink}>
      {[95,172,227].map((x,i)=><g key={x} transform={'translate('+x+' '+(i===1?37:53)+')'}>
        <path d="M-1 0h2l2 66h-6Z"/>
        {[0,120,240].map(a=><path key={a} transform={'rotate('+a+')'} d="M0 3Q-6-4 1-32L2 0Z"/>)}
      </g>)}
    </g> : <g>
      {[60,119,178,237].map((x,i)=><g key={x} transform={'translate('+x+' '+(i%2?56:69)+')'}>
        <rect width="54" height="50" fill={i%2?sky:hill}/>
        <path fill={ink} d="M-5 1 27-23 59 1ZM20 15h14v33H20Z"/>
        <path fill={mid} d="M5 8h9v9H5ZM40 8h9v9H40Z"/>
        {topic==="Health"&&i===1&&<path stroke="white" strokeWidth="4" d="M27-15v12m-6-6h12"/>}
      </g>)}
    </g>}
    {[14,32,326,348].map((x,i)=><path key={x} fill={ink} transform={'translate('+x+' '+(i%2?49:37)+')'} d="M0 0 12 30H7L17 46H2V65H-2V46H-17L-7 30H-12Z"/>)}
    <path stroke={ink} strokeWidth="1.6" fill="none" d="M303 27q5-1 8 4 3-5 8-4M285 18q4-1 6 3 2-4 6-3"/>
  </svg>;
}

type Card={valueIds?:string[];reason?:string;id:string;topic:string;name:string;starter:string;joined?:boolean;saved?:boolean;archived?:boolean;following?:boolean;muted?:boolean};
export function Cards({items}:{items:Card[]}) {
  return <div className={styles.grid}>{items.map(c=>
    <a className={styles.card} key={c.id} href={"/circles?c="+encodeURIComponent(c.id)}>
      <Landscape topic={c.topic}/>
      <div className={styles.copy}>
        <span className={styles.label}>{c.topic}{c.reason?" · "+c.reason:""}{c.archived?" · Archived":c.muted?" · Muted":c.following?" · Following":""}{c.joined?" · Joined":""}{c.saved?" · Saved":""}</span>
        <h3>{c.name} <span aria-hidden="true">→</span></h3>
        <p>{c.starter}</p>
        {circleValues(c).length>0&&<small className={styles.values}>{valueNames(circleValues(c))}</small>}
      </div>
    </a>)}</div>;
}
export function FeaturedCircles({items}:{items:Card[]}) {
  return <section className={styles.featured}>
    <div className={styles.row}><h2>{items.some(c=>c.joined||c.saved)?"Your circles":"Find your circle"}</h2>
      <a className="directory-link" href="/circles">See all circles →</a></div>
    <Cards items={items}/>
  </section>;
}
