import type {WorldData} from "./world-model";

const aliasFields=new Set(["другие имена","прозвище / титул","прозвище","псевдоним","самоназвание","альтернативное название","другие названия","синонимы"]);
export function projectProofreadingNames(records:Element[],data:WorldData):string[]{
 const names:string[]=[];
 const add=(value:unknown)=>{if(typeof value==="string"&&value.trim())names.push(value.trim())};
 const aliases=(value:string)=>value.split(/[,;\n/]+/).forEach(add);
 for(const record of records){
  add(Array.from(record.children).find(x=>x.tagName==="name")?.textContent);
  for(const el of Array.from(record.querySelectorAll("aliases,attribute"))){
   if(el.tagName==="aliases"||aliasFields.has((el.getAttribute("name")||"").trim().toLocaleLowerCase("ru")))aliases(el.textContent||"");
  }
 }
 for(const event of data.events??[])add(event.name);
 for(const page of data.timelinePages??[])add(page.name);
 for(const arc of data.arcs??[])add(arc.name);
 for(const calendar of data.calendars??[]){
  add(calendar.name);add(calendar.era);
  for(const month of calendar.months??[])add(month.name);
  for(const day of calendar.weekdays??[])add(day);
  for(const season of calendar.seasons??[])add(season.name);
  for(const holiday of calendar.holidays??[])add(holiday.name);
 }
 for(const system of data.systems??[]){add(system.name);for(const node of system.nodes??[])add(node.name)}
 for(const map of data.maps??[]){
  add(map.name);add(map.unit);
  for(const layer of map.layers??[])add(layer.name);
  for(const feature of map.features??[]){add(feature.name);add(feature.legendLabel)}
 }
 return [...new Set(names)];
}

const tokens=(text:string)=>text.normalize("NFC").match(/[\p{L}\p{M}]+/gu)??[];
const key=(text:string)=>text.normalize("NFC").toLocaleLowerCase("ru");
// Conservative exact case forms for unfamiliar Russian proper names. No fuzzy
// matching or arbitrary prefix acceptance: misspellings of names still show.
function caseForms(original:string):string[]{
 if(!/^[А-ЯЁ][а-яё]{3,}$/u.test(original))return [];
 const word=key(original);
 if(word.endsWith("ия"))return ["и","ю","ей","ею"].map(e=>word.slice(0,-1)+e);
 if(word.endsWith("ий"))return ["я","ю","ем","и"].map(e=>word.slice(0,-1)+e);
 if(word.endsWith("а")){
  const stem=word.slice(0,-1);
  return [/[гкхжчшщ]$/.test(stem)?"и":"ы","е","у","ой","ою"].map(e=>stem+e);
 }
 if(word.endsWith("я"))return ["и","е","ю","ей","ею"].map(e=>word.slice(0,-1)+e);
 if(word.endsWith("й"))return ["я","ю","ем","е"].map(e=>word.slice(0,-1)+e);
 if(word.endsWith("ь"))return ["я","ю","ем","е","и","ью"].map(e=>word.slice(0,-1)+e);
 if(/[бвгджзклмнпрстфхцчшщ]$/.test(word))return ["а","у","ом","е"].map(e=>word+e);
 return [];
}
export function projectProofreadingDictionary(names:string[]){
 const words=new Set<string>();
 for(const name of names)for(const token of tokens(name)){
  words.add(key(token));for(const form of caseForms(token))words.add(form);
 }
 return {contains(text:string){const parts=tokens(text);return parts.length>0&&parts.every(word=>words.has(key(word)))}};
}
