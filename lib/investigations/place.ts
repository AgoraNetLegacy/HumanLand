export const regions = {
  Canada: [
    "Alberta","British Columbia","Manitoba","New Brunswick","Newfoundland and Labrador",
    "Northwest Territories","Nova Scotia","Nunavut","Ontario","Prince Edward Island",
    "Quebec","Saskatchewan","Yukon"
  ],
  "United States": [
    "Alabama","Alaska","Arizona","Arkansas","California","Colorado","Connecticut","Delaware",
    "District of Columbia","Florida","Georgia","Hawaii","Idaho","Illinois","Indiana","Iowa",
    "Kansas","Kentucky","Louisiana","Maine","Maryland","Massachusetts","Michigan","Minnesota",
    "Mississippi","Missouri","Montana","Nebraska","Nevada","New Hampshire","New Jersey",
    "New Mexico","New York","North Carolina","North Dakota","Ohio","Oklahoma","Oregon",
    "Pennsylvania","Rhode Island","South Carolina","South Dakota","Tennessee","Texas","Utah",
    "Vermont","Virginia","Washington","West Virginia","Wisconsin","Wyoming",
    "American Samoa","Guam","Northern Mariana Islands","Puerto Rico","U.S. Virgin Islands"
  ]
};
export type Place = {country:keyof typeof regions|""; region:string; city:string};
export const noPlace:Place={country:"",region:"",city:""};
export const placeKey="humanland.challenge-place.v1";

export function validatedPlace(value:unknown):Place|null {
  if(!value || typeof value!=="object")return null;
  const {country,region,city}=value as Place;
  if(country!=="Canada" && country!=="United States")return null;
  if(typeof region!=="string" || (region!==""&&!regions[country].includes(region)))return null;
  if(typeof city!=="string" || city.length>80 || (city&&!region))return null;
  const name=city.trim().normalize("NFC");
  if(name && (!/^[\p{L}\p{M}\p{N} .’'ʻʼ()-]+$/u.test(name)||!/[\p{L}]/u.test(name)))return null;
  return {country,region,city:name};
}

export function placeLabel(place:Place){
  return [place.city,place.region,place.country].filter(Boolean).join(", ");
}

export function readPlace(){
  try{return validatedPlace(JSON.parse(sessionStorage.getItem(placeKey)??"null"));}
  catch{return null;}
}

export function savePlace(place:Place){
  try{
    const clean=validatedPlace(place);
    if(clean) sessionStorage.setItem(placeKey,JSON.stringify(clean));
    else sessionStorage.removeItem(placeKey);
    return true;
  }catch{return false;}
}

export function scopedQuestion(question:string,place:Place){
  const label=placeLabel(place);
  if(!label)return question;
  if(place.city && question.includes("in this city?"))return question.replace("in this city?","in "+label+"?");
  if(!place.city && question.includes("in this city?"))return question.replace("in this city?","in different communities across "+label+"?");
  return label+" — "+question;
}
