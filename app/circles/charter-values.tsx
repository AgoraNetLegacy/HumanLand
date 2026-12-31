import {valueIds,values} from "@/lib/values";
import s from "./circles.module.css";

export function CharterValues({selected=[]}:{selected?:string[]}){
  return <fieldset className={s.choices}>
    <legend>Foundational Circles</legend>
    <p>Choose the values behind this community’s purpose. Members can see these tags and their history. Leave all unchecked to use the topic suggestions. Other has no suggested values.</p>
    <div>{valueIds.map(id=><label key={id}>
      <input type="checkbox" name="valueIds" value={id} defaultChecked={selected.includes(id)}/>
      {values[id].name}
    </label>)}</div>
  </fieldset>;
}
