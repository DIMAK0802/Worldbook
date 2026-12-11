import {crosses,inCard,type Point} from "./relation-layout";
import {Position,MarkerType,type Node,type Edge} from "@xyflow/react";
export type PersonCard={id:string,name:string,role:string,image:string,x:number,y:number};
export type RelationCard={id:string,from:string,to:string,label:string,typeLabel?:string,laneOffset?:number,routeOffset?:number,showLabel?:boolean,dimmed?:boolean,color:string,line:string,direction:string,selected:boolean};
export type PersonNode=Node<PersonCard,"person">;
export type RelationEdge=Edge<RelationCard,"relation">;
export const sides=[Position.Top,Position.Right,Position.Bottom,Position.Left];
const width=200,height=84,port=13;
export function graphNodes(people:PersonCard[]):PersonNode[]{
 return people.map(p=>({id:p.id,type:"person",data:p,position:{x:p.x-width/2,y:p.y-height/2},width,height,handles:sides.flatMap(side=>{
  const x=side===Position.Left?-port/2:side===Position.Right?width-port/2:(width-port)/2;
  const y=side===Position.Top?-port/2:side===Position.Bottom?height-port/2:(height-port)/2;
  return [{id:"port-"+side,type:"source" as const,position:side,x,y,width:port,height:port},{id:"target-"+side,type:"target" as const,position:side,x,y,width:port,height:port}];
 })}));
}
const endpoint=(p:PersonCard,side:Position):Point=>({x:p.x+(side===Position.Left?-100:side===Position.Right?100:0),y:p.y+(side===Position.Top?-42:side===Position.Bottom?42:0)});
export function curvePoints(a:Point,b:Point,offset:number){
 const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy)||1,c={x:(a.x+b.x)/2-dy/length*offset*2,y:(a.y+b.y)/2+dx/length*offset*2};
 return {control:c,points:Array.from({length:17},(_,i)=>{const t=i/16,u=1-t;return {x:u*u*a.x+2*u*t*c.x+t*t*b.x,y:u*u*a.y+2*u*t*c.y+t*t*b.y}})};
}
function routeScore(points:Point[],obstacles:PersonCard[],routed:Point[][]){
 let cost=0;
 for(let i=1;i<points.length-1;i++){for(const p of obstacles)if(inCard(points[i],p,14))cost+=100;}
 for(const other of routed){for(let i=1;i<points.length;i++)for(let j=1;j<other.length;j++)if(crosses(points[i-1],points[i],other[j-1],other[j]))cost+=6;}
 return cost;
}
export function graphEdges(people:PersonCard[],relations:RelationCard[]):RelationEdge[]{
 const map=new Map(people.map(p=>[p.id,p]));
 const groups=new Map<string,RelationCard[]>();const pair=(r:RelationCard)=>JSON.stringify([r.from,r.to].sort());
 for(const r of relations){const key=pair(r),group=groups.get(key)||[];group.push(r);groups.set(key,group)}
 const routed:Point[][]=[];return relations.flatMap(r=>{const a=map.get(r.from),b=map.get(r.to);if(!a||!b||a===b)return [];
  const dx=b.x-a.x,dy=b.y-a.y;
  const side=Math.abs(dx/100)>Math.abs(dy/42)?dx>=0?Position.Right:Position.Left:dy>=0?Position.Bottom:Position.Top;
  const opposite=side===Position.Right?Position.Left:side===Position.Left?Position.Right:side===Position.Top?Position.Bottom:Position.Top;
  const marker={type:MarkerType.ArrowClosed,color:r.color,width:9,height:9};
  const group=groups.get(pair(r))!,laneOffset=(group.indexOf(r)-(group.length-1)/2)*44*(r.from<r.to?1:-1);
  const start=endpoint(a,side),end=endpoint(b,opposite),obstacles=people.filter(p=>p.id!==a.id&&p.id!==b.id);
  const offsets=[laneOffset,laneOffset+65,laneOffset-65,laneOffset+130,laneOffset-130,laneOffset+200,laneOffset-200,laneOffset+300,laneOffset-300];
  let routeOffset=laneOffset,best=Infinity,bestPoints:Point[]=[];
  for(const offset of offsets){const {points}=curvePoints(start,end,offset),score=routeScore(points,obstacles,relations.length<=45?routed:[])+Math.abs(offset-laneOffset)*.075;if(score<best){best=score;routeOffset=offset;bestPoints=points}}
  routed.push(bestPoints);
  return [{id:"relation-"+r.id,source:r.from,target:r.to,sourceHandle:"port-"+side,targetHandle:"target-"+opposite,type:"relation" as const,data:{...r,laneOffset,routeOffset},markerEnd:r.direction==="none"?undefined:marker,markerStart:r.direction==="both"?marker:undefined,selected:r.selected,zIndex:r.selected?5:1}];
 });
}
