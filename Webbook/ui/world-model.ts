import type {WorldMap} from "./map-model";
import type {JSONContent} from "@tiptap/react";
export type Calendar={id:string,name:string,months:{name:string,days:number}[],weekdays:string[],leapEvery:number,leapMonth:number,epoch:number,era:string,holidays?:{id:string,name:string,month:number,day:number}[],seasons?:{id:string,name:string,month:number,day:number}[]};
export type DateParts={year:number,month:number,day:number};
export type TimelinePage={id:string,name:string,tracks:string[]};
export type Event={timelinePage?:string,boardOrder?:number,id:string,name:string,calendar:string,start:string,end:string,track:string,description:string,people:string[],causes:string[],x:number,y:number};
export type SystemNode={id:string,name:string,description:string,person:string,x:number,y:number,color:string};
export type SystemEdge={id:string,from:string,to:string,label:string};
export type System={id:string,name:string,nodes:SystemNode[],edges:SystemEdge[]};
export type ArcPoint={event:string,notes:string,values:Record<string,string>};
export type Arc={id:string,person:string,name:string,fields:string[],points:ArcPoint[]};
export type ManuscriptVersion={id:string,date:string,text:string,name:string,document?:JSONContent};
export type ManuscriptComment={id:string,quote:string,text:string,resolved:boolean};
export type ManuscriptStatus="planned"|"draft"|"review"|"revised"|"final";
export type ManuscriptStyle={font:"serif"|"sans"|"mono",size:number,spacing:number,width:number,align:"left"|"justify"|"center",indent:boolean,pageLayout?:"a4"|"flow",orientation?:"portrait"|"landscape",margins?:"normal"|"narrow"|"wide",zoom?:number,zoomMode?:"auto"|"width"|"manual"};
export type ManuscriptChapter={id:string,name:string,text:string,document?:JSONContent,summary?:string,notes?:string,status?:ManuscriptStatus,goal?:number,versions?:ManuscriptVersion[],comments?:ManuscriptComment[]};
export type Manuscript={id:string,name:string,chapters:ManuscriptChapter[],goal?:number,style?:ManuscriptStyle};
export type WorldData={maps:WorldMap[],timelinePages?:TimelinePage[],calendars:Calendar[],events:Event[],systems:System[],arcs:Arc[],manuscripts:Manuscript[]};
export const emptyWorld=():WorldData=>({maps:[],calendars:[],events:[],systems:[],arcs:[],manuscripts:[]});
export function readWorld(root:Element):WorldData{const el=Array.from(root.children).find(x=>x.tagName==="worldModules");if(!el)return emptyWorld();const raw=JSON.parse(el.textContent||"{}");return {...emptyWorld(),...raw,maps:Array.isArray(raw?.maps)?raw.maps:[],manuscripts:Array.isArray(raw?.manuscripts)?raw.manuscripts:[]};}
export function writeWorld(root:Element,data:WorldData){let el=Array.from(root.children).find(x=>x.tagName==="worldModules");if(!el){el=root.ownerDocument.createElement("worldModules");el.setAttribute("version","1");root.append(el)}el.textContent=JSON.stringify(data)}
export const uid=()=>crypto.randomUUID();
export const gregorian:Calendar={id:"gregorian",name:"Григорианский",months:["Январь","Февраль","Март","Апрель","Май","Июнь","Июль","Август","Сентябрь","Октябрь","Ноябрь","Декабрь"].map((name,i)=>({name,days:[31,28,31,30,31,30,31,31,30,31,30,31][i]})),weekdays:["Пн","Вт","Ср","Чт","Пт","Сб","Вс"],leapEvery:4,leapMonth:2,epoch:0,era:"н. э."};
export function leap(c:Calendar,y:number){return c.id==="gregorian"?y%4===0&&(y%100!==0||y%400===0):c.leapEvery>0&&y%c.leapEvery===0}
export function daysInMonth(c:Calendar,y:number,m:number){return (c.months[m-1]?.days||0)+(m===c.leapMonth&&leap(c,y)?1:0)}
export function parseDate(s:string):DateParts|null{const m=/^(-?\d{1,6})-(\d{1,3})-(\d{1,3})$/.exec(s.trim());return m?{year:Number(m[1]),month:Number(m[2]),day:Number(m[3])}:null}
const floor=Math.floor;
function yearStart(c:Calendar,y:number){const n=y-1,base=c.months.reduce((s,m)=>s+m.days,0);return n*base+(c.id==="gregorian"?floor(n/4)-floor(n/100)+floor(n/400):c.leapEvery>0?floor(n/c.leapEvery):0)}
export function dateToDay(c:Calendar,s:string):number|null{const d=parseDate(s);if(!d||d.month<1||d.month>c.months.length||d.day<1||d.day>daysInMonth(c,d.year,d.month))return null;let n=yearStart(c,d.year)+c.epoch+d.day-1;for(let m=1;m<d.month;m++)n+=daysInMonth(c,d.year,m);return n}
export function dayToDate(c:Calendar,day:number):DateParts{let lo=-1000001,hi=1000002;while(hi-lo>1){const m=floor((lo+hi)/2);if(yearStart(c,m)+c.epoch<=day)lo=m;else hi=m}let rest=day-yearStart(c,lo)-c.epoch,month=1;while(month<c.months.length&&rest>=daysInMonth(c,lo,month)){rest-=daysInMonth(c,lo,month);month++}return {year:lo,month,day:rest+1}}
export function formatDate(d:DateParts){return d.year+"-"+String(d.month).padStart(2,"0")+"-"+String(d.day).padStart(2,"0")}
export function eventDay(e:Event,calendars:Calendar[],end=false){const c=[gregorian,...calendars].find(c=>c.id===e.calendar);return c?partialDay(c,end?e.end||e.start:e.start,end):null}
export function eventOrder(events:Event[],calendars:Calendar[]){return [...events].sort((a,b)=>(eventDay(a,calendars)??Infinity)-(eventDay(b,calendars)??Infinity)||a.name.localeCompare(b.name,"ru"))}
export function stateAt(arc:Arc,eventId:string,events:Event[],calendars:Calendar[],base:Record<string,string>){const ordered=eventOrder(events,calendars);const index=ordered.findIndex(e=>e.id===eventId);const state={...base};if(index<0)return state;for(const e of ordered.slice(0,index+1)){const p=arc.points.find(p=>p.event===e.id);if(p)Object.assign(state,p.values)}return state}
export function deleteEvent(data:WorldData,id:string):WorldData{return {...data,events:data.events.filter(e=>e.id!==id).map(e=>({...e,causes:e.causes.filter(c=>c!==id)})),arcs:data.arcs.map(a=>({...a,points:a.points.filter(p=>p.event!==id)}))}}

export function partialDay(c:Calendar,s:string,end=false):number|null{
 const raw=s.trim().replace(/^~\s*/,""),match=/^(-?\d{1,6})(?:-(\d{1,3}))?$/.exec(raw);
 if(!match)return dateToDay(c,raw);
 const year=Number(match[1]),month=match[2]?Number(match[2]):end?c.months.length:1;
 return dateToDay(c,formatDate({year,month,day:end?daysInMonth(c,year,month):1}));
}
export function ageAtDay(birth:string,day:number|null){
 if(day===null)return null;const b=partialDay(gregorian,birth);if(b===null||day<b)return null;
 const a=dayToDate(gregorian,day),d=dayToDate(gregorian,b);
 const age=a.year-d.year-(a.month<d.month||a.month===d.month&&a.day<d.day?1:0);
 return (parseDate(birth)?"":"~")+age;
}
