/// <reference types="vite/client" />
import React,{useState} from "react";
import {fn} from "storybook/test";
import preview from "../.storybook/preview";
import {MapWorkspace} from "../ui/map-workspace";
import {createWorldMap,featureFromPoints,type WorldMap} from "../ui/map-model";
import {emptyWorld,type WorldData} from "../ui/world-model";
import mapImage from "./fixtures/atlas-map.png?inline";
const map:WorldMap={...createWorldMap("world","Семь маяков"),description:"Тестовая карта вымышленного архипелага.",image:mapImage,scale:40,unit:"км",grid:false,layers:[{id:"base",name:"География",visible:true,locked:false},{id:"journey",name:"Путешествие",visible:true,locked:false}],features:[
 {...featureFromPoints("port","pin","base",[{x:.2,y:.42}],"#e2bd85"),name:"Северный порт",icon:"port",reference:{kind:"record",id:"port-record"}},
 {...featureFromPoints("capital","pin","base",[{x:.44,y:.32}],"#d88da1"),name:"Арден",icon:"capital"},
 {...featureFromPoints("zone","polygon","base",[{x:.68,y:.25},{x:.9,y:.25},{x:.94,y:.55},{x:.78,y:.58},{x:.69,y:.42}],"#69c6a3"),name:"Восточная область",opacity:.22},
 {...featureFromPoints("route","route","journey",[{x:.2,y:.42},{x:.48,y:.54},{x:.68,y:.63},{x:.83,y:.48}],"#f1c26d"),name:"Путь экспедиции"},
 {...featureFromPoints("note","note","journey",[{x:.37,y:.79}],"#e4b961"),name:"Зимняя стоянка",note:"Склад припасов"}
]};
function AtlasDemo(args:React.ComponentProps<typeof MapWorkspace>){const [data,setData]=useState(args.data);return <div className="graph-workspace wm-shell" style={{height:"min(92vh,760px)",width:"100%",padding:12}}><MapWorkspace {...args} data={data} update={setData}/></div>}
const meta=preview.meta({title:"Worldbook/Maps",component:MapWorkspace,tags:["autodocs"],args:{data:{...emptyWorld(),maps:[map]},update:fn(),records:[{id:"port-record",name:"Северный порт",label:"Локация"}],onPage:fn(),openRecord:fn(),openWorld:fn()},parameters:{layout:"fullscreen",docs:{story:{inline:false,iframeHeight:640}}},render:args=><AtlasDemo {...args}/>});
export const Atlas=meta.story({name:"Атлас с объектами"});
export const Empty=meta.story({name:"Пустой атлас",args:{data:emptyWorld()}});
