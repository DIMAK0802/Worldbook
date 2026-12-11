import {eventDay,eventOrder,type Calendar,type Event,type TimelinePage,type WorldData} from "./world-model";
export const MAIN_TIMELINE="main";
export const eventPage=(e:Event)=>e.timelinePage||MAIN_TIMELINE;
export const eventTrack=(e:Event)=>e.track||"Общая";
export function timelinePages(data:WorldData):TimelinePage[]{
 const pages=data.timelinePages||[];
 const result=pages.some(p=>p.id===MAIN_TIMELINE)?[...pages]:[{id:MAIN_TIMELINE,name:"Основная хронология",tracks:[]},...pages];
 for(const e of data.events){const id=eventPage(e);if(!result.some(p=>p.id===id))result.push({id,name:"Хронология",tracks:[]})}
 return result;
}
export function boardEvents(events:Event[],calendars:Calendar[]):Event[]{
 return eventOrder(events,calendars).sort((a,b)=>(a.boardOrder??Infinity)-(b.boardOrder??Infinity));
}
export function moveTimelineCard(events:Event[],calendars:Calendar[],page:string,id:string,track:string,before?:string):Event[]{
 const moving=events.find(e=>e.id===id);if(!moving||eventPage(moving)!==page)return events;
 const dest=boardEvents(events.filter(e=>eventPage(e)===page&&eventTrack(e)===track&&e.id!==id),calendars);
 const index=before?dest.findIndex(e=>e.id===before):-1;const original=boardEvents(events.filter(e=>eventPage(e)===page&&eventTrack(e)===track),calendars);const forward=eventTrack(moving)===track&&before&&original.findIndex(e=>e.id===id)<original.findIndex(e=>e.id===before);dest.splice(index<0?dest.length:index+(forward?1:0),0,{...moving,track});
 const order=new Map(dest.map((e,i)=>[e.id,i]));
 return events.map(e=>order.has(e.id)?{...e,track,boardOrder:order.get(e.id)}:e);
}
export function packTimeline(events:Event[],calendars:Calendar[],min:number,range:number,width:number){
 const ends:number[]=[];
 return eventOrder(events,calendars).flatMap(e=>{
  const start=eventDay(e,calendars);if(start===null)return [];
  const end=Math.max(start,eventDay(e,calendars,true)??start);
  const left=Math.max(0,(start-min)/range*width),length=Math.max(12,(end-start)/range*width);
  let row=ends.findIndex(v=>v+8<=left);if(row<0)row=ends.length;
  ends[row]=left+Math.max(135,length);
  return [{event:e,left,width:length,row}];
 });
}
