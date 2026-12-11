import React,{useRef,useState,useCallback} from "react";
import {OptionPopup} from "./choices";
import type {RecordKind} from "./catalog-model";
export type ReferenceKind=RecordKind|"timeline"|"calendars"|"systems"|"arcs"|"maps";
export type ProjectReference={id:string;name:string;kind:ReferenceKind;label:string;open:()=>void};
const fieldKinds:Record<string,ReferenceKind[]>={};
function fields(kinds:ReferenceKind[],names:string){for(const n of names.split("|"))fieldKinds[n.toLocaleLowerCase("ru")]=kinds}
fields(["locations"],"Место рождения|Место жительства|Гражданство|Местоположение|Столица|Территория|Регион|Ареал|Среда обитания|Место происхождения|Штаб|Святые места|Локация|Локации|Место действия|Страна|Город|Родина|Местность|Место|Расположение");
fields(["species"],"Раса / вид|Раса|Вид|Расы|Виды|Расы и виды");
fields(["languages"],"Язык|Языки|Родной язык|Языковая семья|Диалекты");
fields(["organizations"],"Организация / фракция|Организация|Организации|Фракция|Фракции|Гильдия|Подразделение|Организация / место работы");
fields(["cultures"],"Культура|Культуры");fields(["religions"],"Религия|Религии|Вера|Вероисповедание");
fields(["philosophies"],"Философия|Философии|Мировоззрение|Школа мысли");
fields(["magic"],"Магия|Магическая система|Магические системы|Школы магии");
fields(["items"],"Предмет|Предметы|Оружие|Артефакт|Артефакты|Валюта|Экипировка|Компонент");
fields(["technology"],"Технология|Технологии");fields(["encyclopedia"],"Статья|Статьи|Энциклопедия");fields(["research","encyclopedia"],"Источник|Источники|Материал исследования");
fields(["characters","organizations"],"Основатель|Создатель|Владелец|Разработчик|Автор|Руководитель|Ответственный|Сторонники|Наставник|Покровитель|Союзники|Противники");fields(["characters"],"Персонаж|Персонажи|Отец|Мать|Родители|Супруг|Супруга|Дети|Семья|Учитель");
fields(["timeline"],"Событие|События|Ключевое событие");fields(["calendars"],"Календарь|Календари");fields(["systems"],"Система|Системы|Иерархия");fields(["arcs"],"Арка развития|Арки развития");fields(["maps"],"Карта|Карты|Атлас");
export function matchingReferences(name:string,entries:ProjectReference[]){const kinds=fieldKinds[name.trim().toLocaleLowerCase("ru")];return kinds?entries.filter(e=>kinds.includes(e.kind)).sort((a,b)=>a.name.localeCompare(b.name,"ru")):[]}
export function referenceFor(value:string,id:string,entries:ProjectReference[]){if(id)return entries.find(e=>e.id===id);const matches=entries.filter(e=>e.name.trim().toLocaleLowerCase("ru")===value.trim().toLocaleLowerCase("ru"));return matches.length===1?matches[0]:undefined}
export function InlineReference({entry,children}:{entry:ProjectReference;children?:React.ReactNode}){return <a className="project-inline-link" href={"worldbook://record/"+encodeURIComponent(entry.id)} title={entry.label+" · "+entry.name} onClick={e=>{e.preventDefault();entry.open()}}>{children||entry.name}</a>}
export function ReferenceValue({value,id,entries}:{value:string,id:string,entries:ProjectReference[]}){const exact=referenceFor(value,id,entries);if(exact)return <InlineReference entry={exact}/>;if(id)return <span title="Связанная запись недоступна">{value}</span>;return <>{value.split(/([;,]\s*|\n)/).map((part,i)=>{const found=referenceFor(part,"",entries);return found?<InlineReference key={i} entry={found}>{part}</InlineReference>:<React.Fragment key={i}>{part}</React.Fragment>})}</>}
export function ReferenceField({name,id,value,target,entries,presets,change}:{name:string,id:string,value:string,target:string,entries:ProjectReference[],presets:string[],change:(value:string,target?:string)=>void}){
 const [open,setOpen]=useState(false),host=useRef<HTMLDivElement>(null),close=useCallback(()=>setOpen(false),[]);
 const linked=referenceFor(value,target,entries),options=[...entries.map(e=>({value:"ref:"+e.id,label:e.name+" · "+e.label})),...presets.filter(p=>!entries.some(e=>e.name===p)).map(p=>({value:p,label:p}))];
 return <div className="reference-field"><div className="appearance-field" ref={host}><input id={id} value={linked?.name||value} placeholder="Выбрать запись или ввести…" onChange={e=>change(e.target.value)}/><button type="button" className="appearance-toggle" title="Выбрать из проекта" aria-label={"Выбрать из проекта: "+name} aria-haspopup="dialog" aria-expanded={open} onClick={()=>setOpen(v=>!v)}>⌄</button>{open&&host.current&&<OptionPopup anchor={host.current} options={options} value={linked?"ref:"+linked.id:value} label={name} onSelect={v=>{const entry=entries.find(e=>"ref:"+e.id===v);change(entry?.name||v,entry?.id)}} onClose={close} custom/>}</div>{linked&&<InlineReference entry={linked}>Открыть ↗</InlineReference>}</div>
}
export function referenceHref(id:string){return "worldbook://record/"+encodeURIComponent(id)}
export function referenceId(href:string){if(!href.startsWith("worldbook://record/"))return "";try{return decodeURIComponent(href.slice("worldbook://record/".length))}catch{return ""}}
