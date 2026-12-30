// Presentation only. Monetary inputs are dollars, percentages are percentage points.
export type Unit = "CAD" | "USD" | "people" | "percent" | "count";
const digits = new Intl.NumberFormat("en-CA", {maximumFractionDigits:2});
const cents = new Intl.NumberFormat("en-CA", {minimumFractionDigits:2,maximumFractionDigits:2});
const scales = [
  [1e12,"trillion"], [1e9,"billion"], [1e6,"million"]
] as const;

export function figure(value:number, unit:Unit) {
  if (!Number.isFinite(value)) throw new RangeError("Expected a finite figure");
  const size=Math.abs(value);
  const sign=value<0?"−":"";
  const money=unit==="CAD"||unit==="USD";
  const prefix=sign+(money?"$":"");
  const suffix=money?" "+unit:unit==="percent"?"%":unit==="count"?"":size===1?" person":" people";
  const exact=prefix+(money&&!Number.isInteger(size)?cents:digits).format(size)+suffix;
  if(unit!=="percent" && size>=1e6){
    for(const [scale,label] of scales){
      // Promote a rounded 1,000 million to 1 billion.
      if(size>=scale*0.999995){
        return {short:prefix+digits.format(size/scale)+" "+label+suffix,exact};
      }
    }
  }
  return {short:exact,exact};
}
