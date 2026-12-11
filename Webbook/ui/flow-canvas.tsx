import {gestureOptions,AdaptiveGraphGestures} from "./graph-gestures";
import {relationAppearance} from "./relation-appearance";
import React,{useEffect,useMemo,useState,useRef} from "react";
import {createPortal} from "react-dom";
import {BookOpen,Link2} from "lucide-react";
import {ReactFlow,Background,Controls,MiniMap,Handle,Position,ConnectionMode,MarkerType,BaseEdge,getSmoothStepPath,useNodesState,useReactFlow,type Node,type Edge,type NodeProps,type EdgeProps,type ReactFlowInstance,type Connection} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {graphNodes,graphEdges,curvePoints,sides,type PersonCard,type RelationCard,type PersonNode,type RelationEdge} from "./flow-model";
type CardActions={open:(id:string)=>void,connect:(id:string)=>void,active:string,counts:Map<string,number>};
const CardContext=React.createContext<CardActions>({open:()=>{},connect:()=>{},active:"",counts:new Map()});
export function Card({data,selected}:NodeProps<PersonNode>){
 const actions=React.useContext(CardContext),active=actions.active===data.id||selected,count=actions.counts.get(data.id)||0;
 const initials=data.name.trim().split(/\s+/).slice(0,2).map(part=>part[0]).join("").toUpperCase()||"?";
 return <div className={"flow-person atlas-card"+(active?" selected":"")} title={data.name}>
 {sides.map(side=><React.Fragment key={side}><Handle type="source" position={side} id={"port-"+side} isConnectableStart isConnectableEnd title="Перетащите к другому персонажу"/><Handle className="flow-target-port" type="target" position={side} id={"target-"+side} isConnectableStart={false} isConnectableEnd/></React.Fragment>)}
 <div className="atlas-portrait">{data.image?<img src={data.image} alt=""/>:<div className="flow-avatar">{initials}</div>}<span className="atlas-seal" title={"Связей на карте: "+count}>{count}</span></div>
 <div className="atlas-copy"><small className="atlas-role">{data.role||"Персонаж"}</small><strong>{data.name}</strong><div className="atlas-actions nodrag nopan">
 <button type="button" title="Открыть досье" aria-label={"Открыть досье: "+data.name} onClick={e=>{e.stopPropagation();actions.open(data.id)}}><BookOpen size={12}/></button>
 <button type="button" title="Создать связь" aria-label={"Создать связь: "+data.name} onClick={e=>{e.stopPropagation();actions.connect(data.id)}}><Link2 size={13}/></button>
 <span className="atlas-rule" aria-hidden="true"/>
 </div></div></div>
}
export function Relation(props:EdgeProps<RelationEdge>){
 const data=props.data!,appearance=relationAppearance(data.line),color=data.color||"#cf946b";
 const a={x:props.sourceX,y:props.sourceY},b={x:props.targetX,y:props.targetY},{control,points}=curvePoints(a,b,data.routeOffset??data.laneOffset??0);
 const d="M"+a.x+" "+a.y+" Q"+control.x+" "+control.y+" "+b.x+" "+b.y,{x,y}=points[8];
 const title=data.selected?data.label:(data.typeLabel||data.label),label=title.length>25?title.slice(0,24)+"…":title,w=Math.max(40,label.length*6.4+16);
 return <g opacity={data.dimmed?.15:1}><BaseEdge id={props.id} path={d} markerStart={props.markerStart} markerEnd={props.markerEnd} style={{fill:"none",stroke:color,strokeOpacity:1,strokeWidth:appearance.width+(data.selected?1.5:0),strokeDasharray:appearance.dash,strokeLinecap:"round",strokeLinejoin:"round"}}/>{appearance.double&&<path d={d} fill="none" stroke="var(--field)" strokeWidth={2} strokeDasharray={appearance.dash} pointerEvents="none"/>}{data.showLabel!==false&&<g transform={`translate(${x},${y-14})`} pointerEvents="none"><rect x={-w/2} y={-10} width={w} height={20} rx={5} fill="var(--surface)" stroke={color} strokeWidth={data.selected?1.6:1}/><text textAnchor="middle" dominantBaseline="central" fill="var(--text)" fontSize={11} fontWeight={600}>{label}</text><title>{title}</title></g>}</g>
}

const nodeTypes={person:Card},edgeTypes={relation:Relation};
// Keep a fitted view fitted when the workspace changes size. A deliberately panned/zoomed view is preserved.
function FitOnResize({onZoom}:{onZoom:(zoom:number)=>void}){
 const marker=useRef<HTMLSpanElement>(null),flow=useReactFlow<PersonNode,RelationEdge>();
 useEffect(()=>{
  const host=marker.current?.closest<HTMLElement>(".react-flow");if(!host)return;
  let width=host.clientWidth,height=host.clientHeight,frame=0;
  const observer=new ResizeObserver(()=>{
   const w=host.clientWidth,h=host.clientHeight;if(w===width&&h===height)return;
   const oldWidth=width,oldHeight=height;width=w;height=h;if(!w||!h)return;
   cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{
    const {x,y,zoom}=flow.getViewport(),bounds=flow.getNodesBounds(flow.getNodes());
    // A viewport that contained the entire graph before resizing should continue to do so.
    if(!oldWidth||!oldHeight||(bounds.x*zoom+x>=-2&&bounds.y*zoom+y>=-2&&(bounds.x+bounds.width)*zoom+x<=oldWidth+2&&(bounds.y+bounds.height)*zoom+y<=oldHeight+2))void flow.fitView({padding:"10%"}).then(()=>onZoom(flow.getZoom()));
   });
  });observer.observe(host);return()=>{observer.disconnect();cancelAnimationFrame(frame)};
 },[flow,onZoom]);
 return <span hidden ref={marker}/>;
}
export function FlowCanvas({people,relations,family,showLabels,minimapHost,onSave,onOpen,onSelect,onConnect,onReady,onZoom,onPickTarget,onCardAction,onClear}:{people:PersonCard[],relations:RelationCard[],family:boolean,showLabels?:boolean,minimapHost:HTMLElement|null,onSave:(id:string,x:number,y:number)=>void,onOpen:(id:string)=>void,onSelect:(id:string)=>void,onConnect:(from:string,to:string)=>void,onReady:(flow:ReactFlowInstance<PersonNode,RelationEdge>)=>void,onZoom:(zoom:number)=>void,onPickTarget:(id:string)=>void,onCardAction?:(id:string)=>void,onClear?:()=>void}){
 const [activeNode,setActiveNode]=useState("");
 const signature=JSON.stringify(people);const initial=useMemo(()=>graphNodes(people),[signature]);
 const [nodes,setNodes,onNodesChange]=useNodesState<PersonNode>(initial);
 useEffect(()=>setNodes(old=>initial.map(n=>({...old.find(x=>x.id===n.id),...n}))),[initial,setNodes]);
 const counts=useMemo(()=>{const result=new Map<string,number>();for(const r of relations){result.set(r.from,(result.get(r.from)||0)+1);result.set(r.to,(result.get(r.to)||0)+1)}return result},[relations]);
 const edges=useMemo(()=>graphEdges(nodes.map(n=>({...n.data,x:n.position.x+100,y:n.position.y+42})),relations.map(r=>({...r,dimmed:!!activeNode&&!r.selected&&r.from!==activeNode&&r.to!==activeNode,showLabel:!!showLabels||r.selected||!!activeNode&&(r.from===activeNode||r.to===activeNode)||!activeNode&&relations.length<=10}))),[nodes,relations,activeNode,showLabels]);
 return <CardContext.Provider value={{open:onOpen,connect:id=>{setActiveNode(id);onCardAction?.(id)},active:activeNode,counts}}><ReactFlow<PersonNode,RelationEdge> nodes={nodes} edges={edges} nodeTypes={nodeTypes} edgeTypes={edgeTypes} onNodesChange={onNodesChange} onNodeDragStop={(_,n)=>onSave(n.id,n.position.x+100,n.position.y+42)} onNodeClick={(_,n)=>{setActiveNode(n.id);onPickTarget(n.id)}} onPaneClick={()=>{setActiveNode("");onClear?.()}} onNodeDoubleClick={(_,n)=>onOpen(n.id)} onEdgeClick={(_,e)=>onSelect(e.data!.id)} connectionMode={ConnectionMode.Loose} onConnect={(c:Connection)=>{if(c.source&&c.target&&c.source!==c.target)onConnect(c.source,c.target)}} isValidConnection={c=>c.source!==c.target} onInit={onReady} onMoveEnd={(_,v)=>onZoom(v.zoom)} {...gestureOptions} forceColorMode="dark" fitView fitViewOptions={{padding:"10%"}} minZoom={.15} maxZoom={2.5} deleteKeyCode={null} nodesDraggable={!family} nodesConnectable={true} edgesReconnectable={false} onlyRenderVisibleElements={false}>
 <AdaptiveGraphGestures onZoom={onZoom}/><FitOnResize onZoom={onZoom}/><Background gap={22} size={1} color="var(--line)"/>{minimapHost&&createPortal(<><Controls showInteractive={false} orientation="horizontal" fitViewOptions={{padding:"10%"}} aria-label="Управление масштабом карты"/><MiniMap pannable zoomable nodeColor="var(--accent)" bgColor="var(--field)" maskColor="color-mix(in srgb,var(--bg) 65%,transparent)" maskStrokeColor="var(--line)" ariaLabel="Мини-карта отношений" style={{width:200,height:112}}/></>,minimapHost)}
 </ReactFlow></CardContext.Provider>
}
