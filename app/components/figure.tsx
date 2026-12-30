import {figure,type Unit} from "@/lib/figures";
import styles from "./figure.module.css";

export function Figure({value,unit}:{value:number;unit:Unit}){
  const {short,exact}=figure(value,unit);
  return <span className={styles.figure}>
    <span>{short}</span>
    {short!==exact&&<span className={styles.exact}>{exact}</span>}
  </span>;
}
