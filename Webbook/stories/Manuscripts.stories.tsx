import React,{useState} from "react";
import {fn} from "storybook/test";
import preview from "../.storybook/preview";
import {ManuscriptWorkspace} from "../ui/manuscript-workspace";
import {emptyWorld,type Manuscript} from "../ui/world-model";

const book:Manuscript={id:"manuscript",name:"Пепел и море",goal:50000,chapters:[{id:"prologue",name:"Пролог",text:"## На берегу\n\nВетер нёс пепел над морем. Вдалеке, над серой водой, мерцали огни семи маяков.\n\n**С рассветом корабль отправится в путь.**",status:"review",goal:1500,summary:"Героиня собирается в путь, обнаружив, что маяк погас.",notes:"Уточнить название корабля."},{id:"chapter-1",name:"Глава 1",text:"Странник увидел далёкий берег.",status:"draft",goal:2500,summary:"Первая встреча в гавани."}]};
function Demo(args:React.ComponentProps<typeof ManuscriptWorkspace>){const [data,setData]=useState(args.data);return <div className="graph-workspace wm-shell" style={{height:"min(92vh,760px)",width:"100%",padding:12}}><ManuscriptWorkspace {...args} data={data} update={setData}/></div>}
const meta=preview.meta({title:"Worldbook/Manuscripts",component:ManuscriptWorkspace,tags:["autodocs"],args:{data:{...emptyWorld(),manuscripts:[book]},update:fn(),onPage:fn(),onDelete:fn()},parameters:{layout:"fullscreen",docs:{story:{inline:false,iframeHeight:640}}},render:args=><Demo {...args}/>});
export const Writing=meta.story({name:"Текст и структура рукописи"});
export const Empty=meta.story({name:"Пустая библиотека рукописей",args:{data:emptyWorld()}});
const richBook:Manuscript={
 id:"rich-book",name:"Архив маяков",chapters:[{
  id:"rich-chapter",name:"Ведомость экспедиции",text:"Северный маяк — проверен.",
  document:{type:"doc",content:[
   {type:"heading",attrs:{level:1,textAlign:"center"},content:[{type:"text",text:"Ведомость экспедиции"}]},
   {type:"paragraph",content:[{type:"text",text:"Северный маяк",marks:[{type:"textStyle",attrs:{fontSize:"18pt",fontFamily:"Georgia, serif",color:"#bc8b52"}},{type:"underline"}]},{type:"text",text:" — проверен."}]},
   {type:"table",content:[{type:"tableRow",content:[
    {type:"tableCell",content:[{type:"paragraph",content:[{type:"text",text:"Участок"}]}]},
    {type:"tableCell",content:[{type:"paragraph",content:[{type:"text",text:"Статус",marks:[{type:"highlight",attrs:{color:"#a6ddb5"}}]}]}]}
   ]}]}
  ]}
 }]
};
export const RichFormatting=meta.story({name:"Расширенное оформление и таблицы",args:{data:{...emptyWorld(),manuscripts:[richBook]}}});