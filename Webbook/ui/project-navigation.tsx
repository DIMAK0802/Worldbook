import React from "react";
import {ChevronDown,ChevronRight,PanelLeftClose,PanelLeftOpen,Plus,UsersRound,Network,GitBranch,CalendarDays,Clock,ChartLine,Images,LayoutTemplate,MapPin,Dna,House,Landmark,Brain,Flame,Package,Languages,BookOpen,Search,Building2,Cpu,Map as MapIcon,BookText} from "lucide-react";
import {catalogSpecs,type CatalogKind,type RecordKind} from "./catalog-model";
import type {WorldTool} from "./world-modules";
export type ProjectNavTool=WorldTool|CatalogKind|"graph"|"images"|"templates"|null;
const catalogIcons={locations:MapPin,species:Dna,cultures:House,religions:Landmark,philosophies:Brain,magic:Flame,items:Package,languages:Languages,encyclopedia:BookOpen,research:Search,organizations:Building2,technology:Cpu};
const groups=[
 {label:"ТВОРЧЕСТВО",items:[{id:"manuscripts",label:"Рукописи",Icon:BookText}]},
 {label:"МИР",items:[{id:null,label:"Персонажи",Icon:UsersRound},{id:"graph",label:"Отношения",Icon:Network},{id:"maps",label:"Карты",Icon:MapIcon},{id:"systems",label:"Системы",Icon:GitBranch},{id:"timeline",label:"Хронология",Icon:Clock},{id:"calendars",label:"Календари",Icon:CalendarDays},{id:"arcs",label:"Арки развития",Icon:ChartLine}]},
 {label:"СПРАВОЧНИКИ",items:(Object.keys(catalogSpecs) as CatalogKind[]).map(id=>({id,label:catalogSpecs[id].label,Icon:catalogIcons[id]}))},
 {label:"БИБЛИОТЕКА",items:[{id:"images",label:"Изображения",Icon:Images},{id:"templates",label:"Шаблоны",Icon:LayoutTemplate}]}
] as const;
export function ProjectNavigation({active,onSelect,recordTree,otherTrees,activeKind,counts,collapsed,onToggle,onCreate}:{active:ProjectNavTool|"versions",onSelect:(id:ProjectNavTool)=>void,recordTree?:React.ReactNode,otherTrees?:Partial<Record<RecordKind,React.ReactNode>>,activeKind?:RecordKind,counts?:Partial<Record<RecordKind,number>>,collapsed?:boolean,onToggle?:()=>void,onCreate?:(kind:RecordKind)=>void}){
 const [expandedKind,setExpandedKind]=React.useState<RecordKind|null>(activeKind||null);React.useEffect(()=>{setExpandedKind(activeKind||null)},[active,activeKind]);
 const integrated=!!counts;
 return <nav className={"project-navigation"+(collapsed?" compact":"")} aria-label="Проводник проекта">
 {integrated&&<div className="nav-heading"><strong>Проводник</strong><button title={collapsed?"Развернуть":"Свернуть"} aria-label={collapsed?"Развернуть проводник":"Свернуть проводник"} onClick={onToggle}>{collapsed?<PanelLeftOpen size={17}/>:<PanelLeftClose size={17}/>}</button></div>}
 {groups.map(group=><section key={group.label}><h2>{group.label}</h2>{group.items.map(({id,label,Icon})=>{
 const selected=active===id||(id===null&&active==="versions"),kind=id===null?"characters":typeof id==="string"&&id in catalogSpecs?id as CatalogKind:null;
 const expanded=integrated&&!collapsed&&!!kind&&expandedKind===kind;
 return <React.Fragment key={id||"people"}><div className="nav-module"><button title={label} aria-label={label} aria-current={selected?"page":undefined} className={selected?"active":""} onClick={()=>{if(kind){setExpandedKind(kind);if(collapsed)onToggle?.()}onSelect(id)}}><Icon size={18} strokeWidth={1.8}/><span>{label}</span>{integrated&&kind&&!collapsed&&<small>{counts?.[kind]||0}</small>}</button>{integrated&&kind&&!collapsed&&<><button className="nav-add" title={"Создать: "+label} aria-label={"Создать: "+label} onClick={()=>{setExpandedKind(kind);onCreate?.(kind)}}><Plus size={15}/></button><button className="nav-expand" title={expanded?"Свернуть раздел":"Развернуть раздел"} aria-expanded={expanded} onClick={()=>{setExpandedKind(expanded?null:kind)}}>{expanded?<ChevronDown size={14}/>:<ChevronRight size={14}/>}</button></>}</div>{expanded&&(kind===activeKind?recordTree:otherTrees?.[kind!])}</React.Fragment>})}</section>)}</nav>
}