import {regions,noPlace,validatedPlace,type Place} from "@/lib/investigations/place";
import s from "./categories.module.css";

export function PlacePicker({place,change,storageError}:{
  place:Place; change:(place:Place)=>void; storageError:boolean;
}){
  const {country,region,city}=place;
  return <fieldset className={s.place}>
    <legend>Where should we look? <span>Optional</span></legend>
    <div>
      <label>Country
        <select aria-label="Country" value={country} onChange={e=>change({...noPlace,country:e.target.value as Place["country"]})}>
          <option value="">Canada &amp; United States</option>
          {Object.keys(regions).map(name=><option key={name}>{name}</option>)}
        </select>
      </label>
      {country&&<label>{country==="Canada"?"Province or territory":"State, district or territory"}
        <select value={region} onChange={e=>change({country,region:e.target.value,city:""})}>
          <option value="">Nationwide</option>
          {regions[country].map(name=><option key={name}>{name}</option>)}
        </select>
      </label>}
      {region&&<label>City or community
        <input value={city} maxLength={80} autoComplete="off" placeholder="Enter a place name"
          aria-invalid={!validatedPlace(place)} onChange={e=>change({...place,city:e.target.value})}/>
      </label>}
      {country&&<button type="button" onClick={()=>change(noPlace)}>Clear place</button>}
    </div>
    {country&&!validatedPlace(place)&&<p role="alert">Enter a place name without an address or leave it blank.</p>}
    {storageError&&<p role="alert">Tab storage is unavailable. Add the place to your workshop question manually.</p>}
    <p>Choose a place to study. This sets the scope of your questions in this tab. We don’t detect your location. Issues marked Data show dated sources where available.</p>
  </fieldset>;
}
