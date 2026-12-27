import {evidenceFor,nearby,rate} from "@/lib/investigations/evidence";
import type {Place} from "@/lib/investigations/place";
import s from "./evidence.module.css";

export function Evidence({label,place}:{label:string;place:Place}){
  const data=evidenceFor(label);
  if(!data)return null;
  const local=nearby(label,place);
  const countries=place.country?[place.country]:["Canada","United States"];
  return <section className={s.panel} aria-label={"Evidence for "+label}>
    <strong>Official statistics</strong>
    <p>Snapshot · reviewed Dec 27, 2026</p>
    {local&&<div className={s.local}>
      <b>{local.area}</b>
      <p>{local.metric}</p>
      <strong>{local.value}</strong>
      <p>{local.period}</p>
      <p>{local.caveat}</p>
      <a href={local.url} target="_blank" rel="noopener noreferrer">{local.publisher} ↗</a>
    </div>}
    {place.region&&!local&&<p>No local figure in this snapshot. The figures below cover a broader area.</p>}
    <h3>Annual price change</h3>
    <p>Each November compared with the previous November. Select a rate to check the source.</p>
    {countries.map(country=>{
      const canadian=country==="Canada";
      const series=canadian?data.canada:data.us;
      const area=canadian?"Canada":"U.S. city average";
      const source=canadian?"Statistics Canada":"U.S. Bureau of Labor Statistics";
      return <div key={country} className={s.series}>
        <b>{area} · {series.measure}</b>
        <div className={s.values}>{series.rates.map((value,index)=>
          <a key={index} href={series.sources[index]} target="_blank" rel="noopener noreferrer"
            aria-label={area+" "+series.measure+" November "+(2025+index)+" "+rate(value)+" · "+source}>
            Nov {2025+index}<strong>{rate(value)} ↗</strong>
          </a>)}</div>
        <span>{source}</span>
      </div>;
    })}
    <p>{data.limit}</p>
    <p><b>What to check next</b> — {data.next}</p>
    <details>
      <summary>How to read these figures</summary>
      <p>Unadjusted 12-month changes in the Consumer Price Index. A smaller positive rate still means prices rose. The U.S. series covers urban consumers. The countries use different baskets and methods.</p>
      {place.country!=="United States"&&<p>Adapted from Statistics Canada, Consumer Price Index, November 2025 and November 2026. This does not constitute an endorsement by Statistics Canada of this product.</p>}
      <p>HumanLand selected these measures for discussion. They are separate from the fictional exercises and workshop findings.</p>
    </details>
  </section>;
}
