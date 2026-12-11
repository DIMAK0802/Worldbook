import React from "react";
import {DndContext,PointerSensor,KeyboardSensor,useSensor,useSensors,closestCenter} from "@dnd-kit/core";
import {SortableContext,useSortable,rectSortingStrategy,sortableKeyboardCoordinates,arrayMove} from "@dnd-kit/sortable";
import {GridLayout,useContainerWidth,type Layout} from "react-grid-layout";
import "react-grid-layout/css/styles.css";

export type PanelBindings=ReturnType<typeof useSortable>;
type Item={id:string,span:number,height:number,x:number|null,y:number|null};
function SortableItem({id,render}:{id:string,render:(bindings:PanelBindings)=>React.ReactNode}){const bindings=useSortable({id});return <>{render(bindings)}</>}
export function PanelWorkspace({items,custom,render,reorder,save}:{items:Item[],custom:boolean,render:(id:string,bindings?:PanelBindings)=>React.ReactNode,reorder:(ids:string[])=>void,save:(layout:Layout)=>void}){
 const sensors=useSensors(useSensor(PointerSensor,{activationConstraint:{distance:7}}),useSensor(KeyboardSensor,{coordinateGetter:sortableKeyboardCoordinates}));
 const {width,containerRef,mounted}=useContainerWidth({measureBeforeMount:true});
 if(!custom)return <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={({active,over})=>{if(!over||active.id===over.id)return;const ids=items.map(i=>i.id);reorder(arrayMove(ids,ids.indexOf(String(active.id)),ids.indexOf(String(over.id))))}}><SortableContext items={items.map(i=>i.id)} strategy={rectSortingStrategy}><div className="canvas">{items.map(i=><SortableItem key={i.id} id={i.id} render={b=>render(i.id,b)}/>)}</div></SortableContext></DndContext>;
 let x=0,y=0,rowHeight=0;
 const layout=items.map(i=>{const w=Math.max(3,Math.min(12,i.span)),h=Math.max(4,Math.round((i.height+10)/40));if(x+w>12){y+=rowHeight;x=0;rowHeight=0}const item={i:i.id,x:i.x??x,y:i.y??y,w,h,minW:3,minH:4,maxH:40};x+=w;rowHeight=Math.max(rowHeight,h);return item});
 return <div ref={containerRef} className="custom-grid">{mounted&&<GridLayout width={width} layout={layout} gridConfig={{cols:12,rowHeight:30,margin:[10,10],containerPadding:[0,0]}} dragConfig={{enabled:true,handle:".panelhead h3",cancel:"input,textarea,button,[contenteditable]"}}
 resizeConfig={{enabled:true,handles:["se"]}} onDragStop={save} onResizeStop={save}>{items.map(i=><div key={i.id} className="grid-panel">{render(i.id)}</div>)}</GridLayout>}</div>
}
