import React,{useEffect,useRef,useState} from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {Plus,Minus,Maximize,Compass} from "lucide-react";
import {worldCoordinates,normalizedCoordinates,ellipsePoints,isPointKind,mapKindLabels,mapIcons,displayDistance,pathDistance,editVertex,type MapPoint,type MapFeature,type WorldMap,type MapKind} from "./map-model";

export type MapTool="select"|"measure"|"move"|"calibrate"|"edit"|MapKind;
type DrawKind=Extract<MapKind,"rectangle"|"ellipse">;
const isDrawTool=(tool:MapTool):tool is DrawKind=>tool==="rectangle"||tool==="ellipse";
type Props={data:WorldMap,tool:MapTool,draft:MapPoint[],selected:string,onPoint:(point:MapPoint)=>void,onDraw:(kind:DrawKind,points:MapPoint[])=>void,onSelect:(id:string)=>void,onMove:(id:string,point:MapPoint)=>void,focusRequest?:{id:string,seq:number},onVertex?:(id:string,points:MapPoint[])=>void,onInsertVertex?:(id:string,index:number,point:MapPoint)=>void,onRemoveVertex?:(id:string,index:number)=>void};
function markerIcon(feature:MapFeature,selected:boolean){
 const root=document.createElement("div");root.className="wb-map-marker "+feature.kind+(selected?" chosen":"");root.dataset.featureId=feature.id;root.style.setProperty("--marker-color",feature.color);root.style.setProperty("--marker-size",feature.size+"px");root.style.setProperty("--map-text-size",feature.textSize+"px");if(feature.labelStyle==="plain")root.classList.add("plain-label");
 if(feature.kind!=="label"){const symbol=document.createElement("span");symbol.className="wb-map-symbol";if(feature.kind==="pin"&&feature.iconImage){const img=document.createElement("img");img.src=feature.iconImage;img.alt="";img.draggable=false;symbol.append(img)}else symbol.textContent=feature.kind==="note"?"✎":mapIcons.find(i=>i.value===feature.icon)?.glyph||"●";root.append(symbol)}
 const label=document.createElement("span");label.className="wb-map-label";label.textContent=feature.name||mapKindLabels[feature.kind];if(feature.kind==="label"||feature.showLabel)root.append(label);
 return L.divIcon({className:"wb-map-leaflet-icon",html:root,iconSize:feature.kind==="label"?[160,26]:[feature.size,feature.size],iconAnchor:feature.kind==="label"?[80,13]:[feature.size/2,feature.size/2]});
}
const geo=(map:WorldMap,points:MapPoint[])=>points.map(p=>worldCoordinates(p,map.width,map.height));
function areaLayer(kind:MapKind,map:WorldMap,points:MapPoint[],options:L.PathOptions):L.Path|null{
 if(points.length<2)return null;
 if(kind==="rectangle")return L.rectangle(L.latLngBounds(geo(map,points)),options);
 if(kind==="ellipse")return L.polygon(geo(map,ellipsePoints(points[0],points[1])),options);
 if(kind==="polygon"&&points.length>=3)return L.polygon(geo(map,points),options);
 return L.polyline(geo(map,points),options);
}

function redrawVector(vector:L.Path,data:WorldMap,kind:MapKind,points:MapPoint[]){
 if(vector instanceof L.Rectangle)vector.setBounds(L.latLngBounds(geo(data,points)));
 else if(vector instanceof L.Polyline)vector.setLatLngs(geo(data,kind==="ellipse"?ellipsePoints(points[0],points[1]):points));
}
function vertexIcon(mid=false){const span=document.createElement("span");span.className=mid?"wb-map-midpoint":"wb-map-vertex";span.textContent=mid?"+":"";return L.divIcon({className:"wb-map-edit-handle",html:span,iconSize:mid?[18,18]:[19,19],iconAnchor:mid?[9,9]:[9.5,9.5]})}

export function MapViewport({data,tool,draft,selected,onPoint,onDraw,onSelect,onMove,focusRequest,onVertex,onInsertVertex,onRemoveVertex}:Props){
 const container=useRef<HTMLDivElement>(null),instance=useRef<L.Map|null>(null),callbacks=useRef({onPoint,onDraw,onSelect,onMove,tool,data,onVertex,onInsertVertex,onRemoveVertex});callbacks.current={onPoint,onDraw,onSelect,onMove,tool,data,onVertex,onInsertVertex,onRemoveVertex};
 const suppressClick=useRef(false); const [zoom,setZoom]=useState(0),[imageError,setImageError]=useState(false),[legendOpen,setLegendOpen]=useState(true);
 const bounds=()=>L.latLngBounds([0,0],[data.height,data.width]);
 function fit(){const map=instance.current;if(map)map.fitBounds(bounds(),{padding:[18,18],animate:false})}
 useEffect(()=>{
  if(!container.current)return;
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const map=L.map(container.current,{crs:L.CRS.Simple,zoomControl:false,attributionControl:false,minZoom:-8,maxZoom:4,zoomSnap:.25,zoomDelta:.5,scrollWheelZoom:true,zoomAnimation:!reduced,fadeAnimation:!reduced,markerZoomAnimation:!reduced,doubleClickZoom:false,maxBounds:bounds().pad(.6),maxBoundsViscosity:.3});
  instance.current=map;
  for(const [name,z] of [["wbMapImage",200],["wbMapGrid",300],["wbMapFeatures",400],["wbMapDraft",450]] as const){const pane=map.createPane(name);pane.style.zIndex=String(z);if(name!=="wbMapFeatures")pane.style.pointerEvents="none"}
  const updateZoom=()=>setZoom(map.getZoom());map.on("zoomend",updateZoom);
  const el=container.current;
  // A browser can dispatch the compatibility click long after pointerup. Suppress
  // that one click, not the next independent gesture (which starts with pointerdown).
  const clearClick=()=>{suppressClick.current=false};
  const guardClick=(e:MouseEvent)=>{if(suppressClick.current){suppressClick.current=false;e.preventDefault();e.stopImmediatePropagation()}};
  el.addEventListener("pointerdown",clearClick,true);el.addEventListener("click",guardClick,true);
  map.on("click",event=>{if(isDrawTool(callbacks.current.tool))return;const current=callbacks.current,d=current.data;if(event.latlng.lat<0||event.latlng.lat>d.height||event.latlng.lng<0||event.latlng.lng>d.width)return;current.onPoint(normalizedCoordinates(event.latlng.lat,event.latlng.lng,d.width,d.height))});
  let frame=0,fitOnce=false;const resize=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{if(!container.current?.clientWidth||!container.current.clientHeight)return;map.invalidateSize({pan:false});if(!fitOnce){map.fitBounds(bounds(),{padding:[18,18],animate:false});updateZoom();fitOnce=true}})};
  map.fitBounds(bounds(),{padding:[18,18],animate:false});updateZoom();const observer=new ResizeObserver(resize);observer.observe(container.current);resize();
  return ()=>{el.removeEventListener("pointerdown",clearClick,true);el.removeEventListener("click",guardClick,true);observer.disconnect();cancelAnimationFrame(frame);map.remove();instance.current=null};
 },[data.id,data.width,data.height]);
 // Pointer capture keeps the live draft attached to the cursor even outside the canvas.
 // The persistent model is changed only once, when a valid gesture is released.
 useEffect(()=>{
  const map=instance.current,el=container.current;if(!map||!el||!isDrawTool(tool))return;
  const kind=tool;
  let gesture:{id:number,start:L.Point,points:MapPoint[],last:L.Point}|null=null,preview:L.Path|null=null;
  const previousDragging=map.dragging.enabled();map.dragging.disable();
  const local=(e:PointerEvent)=>map.mouseEventToContainerPoint(e);
  const coord=(p:L.Point)=>{const pos=map.containerPointToLatLng(p);return normalizedCoordinates(pos.lat,pos.lng,data.width,data.height)};
  const cleanup=()=>{const id=gesture?.id;gesture=null;preview?.remove();preview=null;if(id!==undefined&&el.hasPointerCapture(id))el.releasePointerCapture(id)};
  const pointsFor=(end:L.Point,shift:boolean)=>{if(!gesture)return [];const a=gesture.points[0],b=coord(end);if(shift){const dx=(b.x-a.x)*data.width,dy=(b.y-a.y)*data.height,sx=dx<0?-1:1,sy=dy<0?-1:1;const size=Math.min(Math.max(Math.abs(dx),Math.abs(dy)),(sx>0?1-a.x:a.x)*data.width,(sy>0?1-a.y:a.y)*data.height);return [a,{x:a.x+sx*size/data.width,y:a.y+sy*size/data.height}]}return [a,b]};
  const paint=(points:MapPoint[])=>{if(preview){redrawVector(preview,data,kind,points);return}preview=areaLayer(kind,data,points,{pane:"wbMapDraft",color:"var(--accent)",weight:3,opacity:1,fillColor:"var(--accent)",fillOpacity:.23,dashArray:"6 4",interactive:false,className:"wb-map-live-draft"});preview?.addTo(map)};
  const update=(e:PointerEvent)=>{if(!gesture||gesture.id!==e.pointerId)return;const p=local(e);gesture.last=p;paint(pointsFor(p,e.shiftKey))};
  const down=(e:PointerEvent)=>{if(e.button!==0||!e.isPrimary||gesture)return;const p=local(e),pos=map.containerPointToLatLng(p);if(pos.lat<0||pos.lat>data.height||pos.lng<0||pos.lng>data.width)return;e.preventDefault();e.stopPropagation();el.focus({preventScroll:true});gesture={id:e.pointerId,start:p,points:[coord(p)],last:p};el.setPointerCapture(e.pointerId)};
  const move=(e:PointerEvent)=>{if(!gesture||gesture.id!==e.pointerId)return;e.preventDefault();e.stopPropagation();update(e)};
  const up=(e:PointerEvent)=>{if(!gesture||gesture.id!==e.pointerId)return;e.preventDefault();e.stopPropagation();const p=local(e),points=pointsFor(p,e.shiftKey),valid=p.distanceTo(gesture.start)>=4&&Math.abs(points[0].x-points[1].x)>.001&&Math.abs(points[0].y-points[1].y)>.001;suppressClick.current=true;cleanup();if(valid)callbacks.current.onDraw(kind,points)};
  const cancel=(e:PointerEvent)=>{if(gesture?.id===e.pointerId)cleanup()};
  const escape=(e:KeyboardEvent)=>{if(e.key==="Escape")cleanup();else if(e.key==="Shift"&&gesture)paint(pointsFor(gesture.last,e.shiftKey))};
  el.addEventListener("pointerdown",down,true);el.addEventListener("pointermove",move,true);el.addEventListener("pointerup",up,true);el.addEventListener("pointercancel",cancel,true);el.addEventListener("lostpointercapture",cancel);window.addEventListener("blur",cleanup);window.addEventListener("keydown",escape,true);window.addEventListener("keyup",escape,true);
  return()=>{cleanup();if(previousDragging)map.dragging.enable();el.removeEventListener("pointerdown",down,true);el.removeEventListener("pointermove",move,true);el.removeEventListener("pointerup",up,true);el.removeEventListener("pointercancel",cancel,true);el.removeEventListener("lostpointercapture",cancel);window.removeEventListener("blur",cleanup);window.removeEventListener("keydown",escape,true);window.removeEventListener("keyup",escape,true)};
 },[tool,data.id,data.width,data.height]);
 useEffect(()=>{
  const map=instance.current,el=container.current;if(!map||!el||!draft.length||(tool!=="polygon"&&tool!=="route"))return;
  const last=worldCoordinates(draft[draft.length-1],data.width,data.height),first=worldCoordinates(draft[0],data.width,data.height);
  const line=L.polyline([],{pane:"wbMapDraft",color:"var(--accent)",weight:2,dashArray:"4 5",opacity:.85,interactive:false,className:"wb-map-segment-preview"}).addTo(map);
  const move=(e:PointerEvent)=>{const position=map.mouseEventToLatLng(e);const p=normalizedCoordinates(position.lat,position.lng,data.width,data.height);const end=worldCoordinates(p,data.width,data.height);line.setLatLngs(tool==="polygon"&&draft.length>=2?[last,end,first]:[last,end])};
  const leave=()=>line.setLatLngs([]);
  el.addEventListener("pointermove",move);el.addEventListener("pointerleave",leave);
  return()=>{line.remove();el.removeEventListener("pointermove",move);el.removeEventListener("pointerleave",leave)};
 },[tool,draft,data.id,data.width,data.height]);
 useEffect(()=>{const map=instance.current;if(!map)return;setImageError(false);
  const layer=data.image?L.imageOverlay(data.image,bounds(),{pane:"wbMapImage",interactive:false,className:"wb-map-image"}).on("error",()=>setImageError(true)):L.rectangle(bounds(),{pane:"wbMapImage",color:"var(--line)",weight:1,fillColor:"var(--surface)",fillOpacity:.72,interactive:false});
  layer.addTo(map);return()=>{layer.remove()};
 },[data.id,data.image,data.width,data.height]);
 useEffect(()=>{const map=instance.current;if(!map||!data.grid)return;const group=L.layerGroup().addTo(map),spacing=data.gridSpacing,style={pane:"wbMapGrid",color:"var(--wb-map-grid)",weight:1,opacity:.65,interactive:false};
  const lines:L.LatLngExpression[][]=[];for(let x=spacing;x<data.width;x+=spacing)lines.push([[0,x],[data.height,x]]);for(let y=spacing;y<data.height;y+=spacing)lines.push([[y,0],[y,data.width]]);if(lines.length)L.polyline(lines,style).addTo(group);
  return()=>{group.remove()};
 },[data.id,data.width,data.height,data.grid,data.gridSpacing]);
 useEffect(()=>{const map=instance.current;if(!map)return;const group=L.layerGroup().addTo(map),selectable=tool==="select";
  for(const f of [...data.features].sort((a,b)=>data.layers.findIndex(l=>l.id===b.layerId)-data.layers.findIndex(l=>l.id===a.layerId))){const layer=data.layers.find(l=>l.id===f.layerId);if(!layer?.visible)continue;const chosen=selected===f.id;
   if(isPointKind(f.kind)){
    const marker=L.marker(worldCoordinates(f.points[0],data.width,data.height),{icon:markerIcon(f,chosen),title:f.name,alt:f.name,keyboard:selectable,interactive:selectable,draggable:selectable&&!layer.locked,zIndexOffset:(data.layers.length-data.layers.findIndex(l=>l.id===f.layerId))*1000+(chosen?500:0),bubblingMouseEvents:false}).addTo(group);
    marker.on("click",()=>callbacks.current.onSelect(f.id));marker.on("dragend",()=>{const p=marker.getLatLng(),d=callbacks.current.data;callbacks.current.onMove(f.id,normalizedCoordinates(p.lat,p.lng,d.width,d.height))});
    const el=marker.getElement();if(el){el.setAttribute("data-feature-id",f.id);el.setAttribute("aria-label",f.name||mapKindLabels[f.kind]);if(!selectable)el.style.pointerEvents="none"}
   }else{
    const vector=areaLayer(f.kind,data,f.points,{pane:"wbMapFeatures",color:f.color,weight:chosen?4:f.kind==="route"?3:2,opacity:f.hotspot&&!chosen?0:chosen?1:.85,fillOpacity:f.hotspot&&!chosen?0:f.opacity,fillColor:f.color,dashArray:f.kind==="route"?"8 5":undefined,interactive:selectable,bubblingMouseEvents:false,className:"wb-map-vector"+(chosen?" chosen":"")});
    if(vector){vector.addTo(group);vector.on("click",()=>callbacks.current.onSelect(f.id));const el=vector.getElement();if(el){el.setAttribute("data-feature-id",f.id);el.setAttribute("aria-label",f.name||mapKindLabels[f.kind]);if(selectable){el.setAttribute("tabindex","0");el.setAttribute("role","button");el.addEventListener("keydown",e=>{if((e as KeyboardEvent).key==="Enter"||(e as KeyboardEvent).key===" "){e.preventDefault();callbacks.current.onSelect(f.id)}})}}if(f.name&&(chosen||f.areaLabel&&!f.hotspot)){const tooltip=document.createElement("span");tooltip.textContent=f.name;tooltip.style.fontSize=f.textSize+"px";vector.bindTooltip(tooltip,{permanent:true,direction:"center",className:"wb-map-tooltip"+(f.labelStyle==="plain"?" plain-label":"")}).openTooltip()}}

    if(vector&&chosen&&tool==="edit"&&!layer.locked){
     f.points.forEach((point,index)=>{
      let movedPoints=f.points;
      const handle=L.marker(worldCoordinates(point,data.width,data.height),{icon:vertexIcon(),draggable:true,keyboard:true,title:"Вершина "+(index+1),zIndexOffset:9000,bubblingMouseEvents:false}).addTo(group);
      const read=()=>{const pos=handle.getLatLng();return normalizedCoordinates(pos.lat,pos.lng,data.width,data.height)};
      handle.on("drag",()=>{movedPoints=editVertex(f.points,index,read(),f.kind);redrawVector(vector,data,f.kind,movedPoints)});
      handle.on("dragend",()=>{const next=editVertex(f.points,index,read(),f.kind);if(next===f.points)handle.setLatLng(worldCoordinates(point,data.width,data.height));else callbacks.current.onVertex?.(f.id,next)});
      if(f.kind==="polygon"||f.kind==="route"){const remove=()=>callbacks.current.onRemoveVertex?.(f.id,index);handle.on("contextmenu",e=>{if(e.originalEvent)L.DomEvent.preventDefault(e.originalEvent);remove()});handle.getElement()?.addEventListener("keydown",e=>{if((e as KeyboardEvent).key==="Delete"||(e as KeyboardEvent).key==="Backspace"){e.preventDefault();remove()}})}
      handle.getElement()?.setAttribute("aria-label","Перетащить вершину "+(index+1));handle.getElement()?.setAttribute("data-vertex-index",String(index));
     });
     if((f.kind==="polygon"||f.kind==="route")&&f.points.length<500){
      const segments=f.kind==="polygon"?f.points.length:f.points.length-1;
      for(let i=0;i<segments;i++){const a=f.points[i],b=f.points[(i+1)%f.points.length],point={x:(a.x+b.x)/2,y:(a.y+b.y)/2};const mid=L.marker(worldCoordinates(point,data.width,data.height),{icon:vertexIcon(true),keyboard:true,title:"Добавить вершину",zIndexOffset:8000,bubblingMouseEvents:false}).addTo(group);mid.on("click",()=>callbacks.current.onInsertVertex?.(f.id,i+1,point));mid.getElement()?.setAttribute("aria-label","Добавить вершину "+(i+1))}
     }
    }
   }
  }
  return()=>{group.remove()};
 },[data.id,data.width,data.height,data.features,data.layers,selected,tool]);
 useEffect(()=>{const map=instance.current;if(!map||!draft.length)return;const group=L.layerGroup().addTo(map),style={pane:"wbMapDraft",color:"var(--accent)",weight:3,opacity:.95,fillOpacity:.16,dashArray:"6 5",interactive:false};
  for(const p of draft)L.circleMarker(worldCoordinates(p,data.width,data.height),{...style,radius:4}).addTo(group);
  if(tool==="measure"&&draft.length>2){for(let i=1;i<draft.length;i++){const a=draft[i-1],b=draft[i],mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2},label=document.createElement("span");label.textContent=displayDistance(pathDistance([a,b],data),data.unit);L.tooltip({permanent:true,direction:"center",className:"wb-map-segment-label",interactive:false}).setLatLng(worldCoordinates(mid,data.width,data.height)).setContent(label).addTo(group)}}
  if(draft.length>=2){const kind=tool==="measure"||tool==="calibrate"||tool==="edit"||tool==="move"||tool==="select"?"route":tool;areaLayer(kind,data,draft,style)?.addTo(group)}
  return()=>{group.remove()};
 },[data.id,data.width,data.height,data.scale,data.unit,draft,tool]);
 useEffect(()=>{const map=instance.current,f=data.features.find(x=>x.id===focusRequest?.id);if(!map||!f||!data.layers.some(l=>l.id===f.layerId&&l.visible))return;const coords=geo(data,f.points);if(isPointKind(f.kind))map.panTo(coords[0],{animate:false});else map.fitBounds(L.latLngBounds(coords),{padding:[70,70],maxZoom:1.5,animate:false})},[focusRequest?.seq,data.id]);
 const stepTarget=90/Math.pow(2,zoom),power=Math.pow(10,Math.floor(Math.log10(Math.max(.001,stepTarget)))),step=[1,2,5,10].map(x=>x*power).reduce((a,b)=>Math.abs(b-stepTarget)<Math.abs(a-stepTarget)?b:a);
 const legend=[...new Map(data.features.filter(f=>data.layers.some(l=>l.id===f.layerId&&l.visible)).map(f=>[(f.legendLabel||f.kind+":"+f.icon)+":"+f.color,f])).values()];
 return <div className="wb-map-view" data-drawing={tool==="select"?undefined:"true"} data-shape-drawing={isDrawTool(tool)?"true":undefined}>
  <div className="wb-map-canvas" ref={container} aria-label="Интерактивная карта" tabIndex={0}/>
  {!data.image&&<div className="wb-map-empty-hint" aria-hidden="true">Чистый лист · загрузите изображение или добавьте собственные метки</div>}
  {imageError&&<div className="wb-map-canvas-error" role="alert">Не удалось показать изображение. Загрузите карту повторно.</div>}
  <div className="wb-map-controls" aria-label="Масштаб карты"><button title="Увеличить" aria-label="Увеличить карту" onClick={()=>instance.current?.zoomIn()}><Plus size={17}/></button><button title="Уменьшить" aria-label="Уменьшить карту" onClick={()=>instance.current?.zoomOut()}><Minus size={17}/></button><button title="Показать целиком" aria-label="Показать карту целиком" onClick={fit}><Maximize size={16}/></button></div>
  {data.compass&&<div className="wb-map-compass" aria-label="Север сверху"><span>С</span><Compass size={33}/><span>Ю</span></div>}
  {data.legend&&legend.length>0&&<div className={"wb-map-legend"+(legendOpen?"":" collapsed")}><button aria-expanded={legendOpen} onClick={()=>setLegendOpen(v=>!v)} className="wb-map-legend-heading">Легенда {legendOpen?"−":"+"}</button>{legendOpen&&legend.map(f=><div key={f.kind+f.icon+f.color+f.legendLabel}><i style={{background:f.color}}/>{f.legendLabel||(f.kind==="pin"?mapIcons.find(i=>i.value===f.icon)?.label:mapKindLabels[f.kind])}</div>)}</div>}
  <div className="wb-map-scale"><span style={{width:step*Math.pow(2,zoom)}}/>{displayDistance(step*data.scale/100,data.unit)}</div>
  {tool==="calibrate"&&draft.length>1&&<output className="wb-map-measure" aria-label="Калибровочный отрезок">{displayDistance(pathDistance(draft,{...data,scale:100}),"пкс")}</output>}
  {tool==="measure"&&draft.length>1&&<output className="wb-map-measure" aria-label="Измеренное расстояние">{displayDistance(pathDistance(draft,data),data.unit)}</output>}
 </div>
}
