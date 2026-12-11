import React,{useEffect,useRef} from "react";
import {PanOnScrollMode,useReactFlow} from "@xyflow/react";
import type {Viewport,XYPosition} from "@xyflow/react";

export const gestureOptions={
 panOnScroll:true,
 panOnScrollMode:PanOnScrollMode.Free,
 panOnScrollSpeed:1,
 zoomOnScroll:false,
 zoomOnPinch:true,
 panOnDrag:true,
 preventScrolling:true,
};

// WheelEvent has no device ID. Recognize discrete wheel ticks; let the
// library handle continuous trackpad scroll and Ctrl-wheel pinch natively.
export function wheelAction(e:Pick<WheelEvent,"deltaX"|"deltaY"|"deltaMode"|"ctrlKey"|"shiftKey">):"pan"|"pinch"|"wheel"{
 if(e.ctrlKey)return "pinch";
 if(e.shiftKey||Math.abs(e.deltaX)>.01||!e.deltaY)return "pan";
 if(e.deltaMode!==0)return "wheel";
 const magnitude=Math.abs(e.deltaY);
 return [100,120,80,48,40].some(tick=>magnitude>=tick&&Math.abs(magnitude/tick-Math.round(magnitude/tick))<.0001)?"wheel":"pan";
}
export function wheelViewport(current:Viewport,point:XYPosition,delta:number,mode:number,min=.15,max=2.5,pinch=false):Viewport{
 const zoom=Math.max(min,Math.min(max,current.zoom*Math.pow(2,-delta*(mode===1?.05:mode===2?1:pinch?.01:.002))));
 const ratio=zoom/current.zoom;
 return {zoom,x:point.x-(point.x-current.x)*ratio,y:point.y-(point.y-current.y)*ratio};
}

// A non-passive capture listener handles discrete wheel ticks and pinch before
// React Flow's wheel handler. Touchpad scrolling and dragging remain native.
export function AdaptiveGraphGestures({onZoom}:{onZoom?:(zoom:number)=>void}){
 const marker=useRef<HTMLSpanElement>(null);
 const flow=useReactFlow();
 const latest=useRef({flow,onZoom});
 latest.current={flow,onZoom};
 useEffect(()=>{
  const root=marker.current?.closest(".react-flow");
  if(!root)return;
  const wheel=(event:Event)=>{
   const e=event as WheelEvent,target=e.target;
   if(!(target instanceof Element)||!target.closest(".react-flow__renderer")||target.closest(".nowheel,.react-flow__minimap,.react-flow__controls") )return;
   const action=wheelAction(e);if(action==="pan")return;
   e.preventDefault();e.stopPropagation();
   const {flow,onZoom}=latest.current;
   const rect=root.getBoundingClientRect();
   const next=wheelViewport(flow.getViewport(),{x:e.clientX-rect.left,y:e.clientY-rect.top},e.deltaY,e.deltaMode,.15,2.5,action==="pinch");
   void flow.setViewport(next);
   onZoom?.(next.zoom);
  };
  root.addEventListener("wheel",wheel,{capture:true,passive:false});
  return ()=>root.removeEventListener("wheel",wheel,true);
 },[]);
 return <span ref={marker} hidden aria-hidden="true"/>;
}
