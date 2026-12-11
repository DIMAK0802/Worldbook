// Map coordinates are normalized to the image, independent of zoom and resolution.
export type MapPoint={x:number,y:number};
export type MapKind="pin"|"note"|"label"|"rectangle"|"ellipse"|"polygon"|"route";
export type MapRef={kind:"record"|"event"|"map"|"system"|"calendar"|"arc",id:string};
export type MapLayer={id:string,name:string,visible:boolean,locked:boolean};
export type MapFeature={id:string,kind:MapKind,layerId:string,points:MapPoint[],name:string,note:string,icon:string,iconImage:string,size:number,showLabel:boolean,legendLabel:string,color:string,opacity:number,hotspot:boolean,areaLabel:boolean,textSize:number,labelStyle:"badge"|"plain",reference:MapRef|null};
export type WorldMap={id:string,name:string,description:string,image:string,width:number,height:number,layers:MapLayer[],features:MapFeature[],scale:number,unit:string,grid:boolean,gridSpacing:number,compass:boolean,legend:boolean};
export const mapKinds:MapKind[]=["pin","note","label","rectangle","ellipse","polygon","route"];
export const mapKindLabels:Record<MapKind,string>={pin:"Метка",note:"Заметка",label:"Подпись",rectangle:"Прямоугольная область",ellipse:"Эллиптическая область",polygon:"Многоугольная область",route:"Маршрут"};
export const mapIcons=[{value:"place",label:"Место",glyph:"●"},{value:"city",label:"Город",glyph:"▰"},{value:"capital",label:"Столица",glyph:"✦"},{value:"fort",label:"Крепость",glyph:"▣"},{value:"flag",label:"Флаг",glyph:"⚑"},{value:"mountain",label:"Горы",glyph:"▲"},{value:"port",label:"Порт",glyph:"⚓"},{value:"star",label:"Звезда",glyph:"✶"},{value:"danger",label:"Опасность",glyph:"!"},{value:"village",label:"Деревня",glyph:"⌂"},{value:"tower",label:"Башня",glyph:"♜"},{value:"castle",label:"Замок",glyph:"♜"},{value:"temple",label:"Храм",glyph:"▲"},{value:"ruins",label:"Руины",glyph:"▧"},{value:"cave",label:"Пещера",glyph:"◒"},{value:"mine",label:"Шахта",glyph:"⛏"},{value:"forest",label:"Лес",glyph:"♠"},{value:"tree",label:"Дерево",glyph:"♣"},{value:"lake",label:"Озеро",glyph:"≈"},{value:"river",label:"Река",glyph:"∿"},{value:"waterfall",label:"Водопад",glyph:"≋"},{value:"bridge",label:"Мост",glyph:"═"},{value:"island",label:"Остров",glyph:"◈"},{value:"camp",label:"Лагерь",glyph:"△"},{value:"fire",label:"Огонь",glyph:"♨"},{value:"inn",label:"Таверна",glyph:"♜"},{value:"market",label:"Рынок",glyph:"▦"},{value:"trade",label:"Торговля",glyph:"¢"},{value:"treasure",label:"Сокровище",glyph:"♦"},{value:"key",label:"Ключ",glyph:"⚿"},{value:"book",label:"Архив",glyph:"▤"},{value:"library",label:"Библиотека",glyph:"▥"},{value:"portal",label:"Портал",glyph:"◎"},{value:"magic",label:"Магия",glyph:"✧"},{value:"moon",label:"Луна",glyph:"☽"},{value:"sun",label:"Солнце",glyph:"☀"},{value:"crystal",label:"Кристалл",glyph:"◇"},{value:"ship",label:"Корабль",glyph:"♧"},{value:"anchor",label:"Якорь",glyph:"⚓"},{value:"road",label:"Дорога",glyph:"↗"},{value:"gate",label:"Врата",glyph:"▣"},{value:"battle",label:"Битва",glyph:"⚔"},{value:"shield",label:"Защита",glyph:"⬟"},{value:"skull",label:"Опасные земли",glyph:"☠"},{value:"healing",label:"Лечение",glyph:"✚"},{value:"person",label:"Персонаж",glyph:"♟"},{value:"creature",label:"Существо",glyph:"✦"},{value:"animal",label:"Животное",glyph:"♞"},{value:"eye",label:"Наблюдение",glyph:"◉"},{value:"message",label:"Послание",glyph:"✉"},{value:"question",label:"Тайна",glyph:"?"},{value:"check",label:"Цель достигнута",glyph:"✓"},{value:"border",label:"Граница",glyph:"┅"},{value:"snow",label:"Снег",glyph:"❄"},{value:"storm",label:"Шторм",glyph:"ϟ"},{value:"world",label:"Мир",glyph:"⊕"},{value:"clock",label:"Событие",glyph:"◷"},{value:"house",label:"Дом",glyph:"⌂"},{value:"dungeon",label:"Подземелье",glyph:"▩"}];
export const mapColors=["#cf946b","#61b7e9","#68c7a0","#bc9aef","#e57893","#e4b961","#76ced0","#e26363"];
export const isArea=(kind:MapKind)=>kind==="rectangle"||kind==="ellipse"||kind==="polygon";
export const isPointKind=(kind:MapKind)=>kind==="pin"||kind==="note"||kind==="label";
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
const finite=(v:unknown,fallback:number)=>typeof v==="number"&&Number.isFinite(v)?v:fallback;
const str=(v:unknown,fallback="",max=10000)=>typeof v==="string"?v.slice(0,max):fallback;
export const clampPoint=(p:MapPoint):MapPoint=>({x:clamp(finite(p?.x,0),0,1),y:clamp(finite(p?.y,0),0,1)});
export const defaultLayer:MapLayer={id:"base",name:"Основной слой",visible:true,locked:false};
export function createWorldMap(id:string,name="Новая карта"):WorldMap{return {id,name,description:"",image:"",width:1200,height:800,layers:[{...defaultLayer}],features:[],scale:100,unit:"пкс",grid:false,gridSpacing:100,compass:true,legend:true}}
export function normalizeMap(value:unknown):WorldMap{
 const v=(value&&typeof value==="object"?value:{}) as Partial<WorldMap>,base=createWorldMap(str(v.id,"map"),str(v.name,"Новая карта",160));
 const layers=Array.isArray(v.layers)?v.layers.filter(x=>x&&typeof x.id==="string").map(l=>({id:l.id,name:str(l.name,"Слой",120),visible:l.visible!==false,locked:l.locked===true})):[];if(!layers.length)layers.push({...defaultLayer});
 const layerIds=new Set(layers.map(l=>l.id));
 const features:MapFeature[]=Array.isArray(v.features)?v.features.filter(f=>f&&typeof f.id==="string"&&mapKinds.includes(f.kind)&&Array.isArray(f.points)).flatMap(f=>{
  const points=f.points.filter(p=>p&&typeof p.x==="number"&&Number.isFinite(p.x)&&typeof p.y==="number"&&Number.isFinite(p.y)).slice(0,500).map(clampPoint),minimum=isPointKind(f.kind)?1:f.kind==="polygon"?3:2;
  if(points.length<minimum)return [];
  const ref=f.reference&&["record","event","map","system","calendar","arc"].includes(f.reference.kind)&&typeof f.reference.id==="string"&&f.reference.id?{kind:f.reference.kind,id:f.reference.id}:null;
  return [{id:f.id,kind:f.kind,layerId:layerIds.has(f.layerId)?f.layerId:layers[0].id,points:isPointKind(f.kind)?[points[0]]:f.kind==="rectangle"||f.kind==="ellipse"?points.slice(0,2):points,name:str(f.name,mapKindLabels[f.kind],200),note:str(f.note),icon:mapIcons.some(i=>i.value===f.icon)?f.icon:"place",iconImage:typeof f.iconImage==="string"&&f.iconImage.length<=300_000&&/^data:image\/(?:png|jpeg|webp);base64,/.test(f.iconImage)?f.iconImage:"",size:clamp(Math.round(finite(f.size,30)),20,64),showLabel:f.showLabel!==false,legendLabel:str(f.legendLabel,"",80),color:typeof f.color==="string"&&/^#[0-9a-f]{6}$/i.test(f.color)?f.color:mapColors[0],opacity:clamp(finite(f.opacity,.35),0,1),hotspot:isArea(f.kind)&&f.hotspot===true,areaLabel:f.areaLabel===true,textSize:clamp(Math.round(finite(f.textSize,f.kind==="label"?17:11)),9,32),labelStyle:f.labelStyle==="plain"?"plain":"badge",reference:ref}];
 }):[];
 return {...base,description:str(v.description),image:typeof v.image==="string"&&v.image.length<=16_000_000&&/^data:image\/(?:png|jpeg|webp);base64,/.test(v.image)?v.image:"",width:clamp(Math.round(finite(v.width,1200)),1,8192),height:clamp(Math.round(finite(v.height,800)),1,8192),layers,features,scale:clamp(finite(v.scale,100),.000001,1e12),unit:str(v.unit,"пкс",16)||"пкс",grid:v.grid===true,gridSpacing:clamp(Math.round(finite(v.gridSpacing,100)),10,8192),compass:v.compass!==false,legend:v.legend!==false};
}
export function featureFromPoints(id:string,kind:MapKind,layerId:string,points:MapPoint[],color=mapColors[0]):MapFeature{return {id,kind,layerId,points:points.map(clampPoint),name:mapKindLabels[kind],note:"",icon:"place",iconImage:"",size:30,showLabel:true,legendLabel:"",color,opacity:.35,hotspot:false,areaLabel:false,textSize:kind==="label"?17:11,labelStyle:"badge",reference:null}}
export const worldCoordinates=(p:MapPoint,width:number,height:number):[number,number]=>[(1-p.y)*height,p.x*width];
export const normalizedCoordinates=(lat:number,lng:number,width:number,height:number):MapPoint=>clampPoint({x:lng/width,y:1-lat/height});
export function pathDistance(points:MapPoint[],map:Pick<WorldMap,"width"|"height"|"scale">){return points.slice(1).reduce((sum,p,i)=>sum+Math.hypot((p.x-points[i].x)*map.width,(p.y-points[i].y)*map.height)*map.scale/100,0)}
export function displayDistance(distance:number,unit:string){return new Intl.NumberFormat("ru-RU",{maximumFractionDigits:distance<1?4:2}).format(distance)+" "+unit}
export function ellipsePoints(a:MapPoint,b:MapPoint,count=48):MapPoint[]{const cx=(a.x+b.x)/2,cy=(a.y+b.y)/2,rx=Math.abs(a.x-b.x)/2,ry=Math.abs(a.y-b.y)/2;return Array.from({length:count},(_,i)=>({x:cx+rx*Math.cos(2*Math.PI*i/count),y:cy+ry*Math.sin(2*Math.PI*i/count)}))}
export function moveFeature(points:MapPoint[],target:MapPoint):MapPoint[]{
 if(!points.length)return [];const xs=points.map(p=>p.x),ys=points.map(p=>p.y),left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
 const dx=clamp(target.x-(left+right)/2,-left,1-right),dy=clamp(target.y-(top+bottom)/2,-top,1-bottom);
 return points.map(p=>clampPoint({x:p.x+dx,y:p.y+dy}));
}
export function removeMapLayer(map:WorldMap,id:string):WorldMap{if(map.layers.length<=1||!map.layers.some(l=>l.id===id))return map;const layers=map.layers.filter(l=>l.id!==id);return {...map,layers,features:map.features.map(f=>f.layerId===id?{...f,layerId:layers[0].id}:f)}}

// Calibrate against a visible known segment; coordinates stay resolution independent.
export function calibrationScale(points:MapPoint[],map:Pick<WorldMap,"width"|"height">,distance:number):number|null{
 const pixels=pathDistance(points,{...map,scale:100});
 return Number.isFinite(distance)&&distance>0&&pixels>=1&&distance*100/pixels<=1e12?distance*100/pixels:null;
}
export function featureArea(feature:Pick<MapFeature,"kind"|"points">,map:Pick<WorldMap,"width"|"height"|"scale">):number{
 const p=feature.points,unit=map.width*map.height*(map.scale/100)**2;
 if(p.length<2)return 0;
 if(feature.kind==="rectangle")return Math.abs((p[0].x-p[1].x)*(p[0].y-p[1].y))*unit;
 if(feature.kind==="ellipse")return Math.PI*Math.abs((p[0].x-p[1].x)*(p[0].y-p[1].y))*unit/4;
 if(feature.kind==="polygon")return Math.abs(p.reduce((sum,a,i)=>{const b=p[(i+1)%p.length];return sum+a.x*b.y-b.x*a.y},0))*unit/2;
 return 0;
}
export function editVertex(points:MapPoint[],index:number,point:MapPoint,kind:MapKind):MapPoint[]{
 if(index<0||index>=points.length)return points;const next=points.map((p,i)=>i===index?clampPoint(point):p);
 if((kind==="rectangle"||kind==="ellipse")&&(Math.abs(next[0].x-next[1].x)<.001||Math.abs(next[0].y-next[1].y)<.001))return points;
 return next;
}
