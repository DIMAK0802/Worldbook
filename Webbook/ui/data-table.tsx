import React,{useMemo,useRef,useState} from "react";
import {useTable,tableFeatures,rowSortingFeature,createSortedRowModel,sortFn_alphanumeric} from "@tanstack/react-table";
import {useVirtualizer} from "@tanstack/react-virtual";
type Row={id:string,element:Element,cells:string[]};
const features=tableFeatures({rowSortingFeature,sortedRowModel:createSortedRowModel(),sortFns:{alphanumeric:sortFn_alphanumeric}});

export function DataTable({columns,rows,keyOf,renderHeader,renderRow}:{columns:Element[],rows:Element[],keyOf:(e:Element)=>string,renderHeader:(col:Element,index:number)=>React.ReactNode,renderRow:(row:Element)=>React.ReactNode}){
 const [query,setQuery]=useState("");const scrollRef=useRef<HTMLDivElement>(null);
 const defs=useMemo(()=>columns.map((col,index)=>({accessorFn:(row:Row)=>row.cells[index]||"",id:keyOf(col),header:col.textContent||"",sortingFn:"alphanumeric"})),[columns,keyOf]);
 const data=useMemo(()=>rows.map(row=>({id:keyOf(row),element:row,cells:Array.from(row.children).filter(c=>c.tagName==="cell").map(c=>c.textContent||"")})).filter(row=>!query.trim()||row.cells.some(c=>c.toLowerCase().includes(query.trim().toLowerCase()))),[rows,keyOf,query]);
 const table=(useTable as (options:unknown)=>any)({features,columns:defs,data,getRowId:(row:Row)=>row.id});
 const visible=table.getRowModel().rows,virtual=visible.length>80;
 const v=useVirtualizer({count:visible.length,getScrollElement:()=>scrollRef.current,estimateSize:()=>48,getItemKey:i=>visible[i].id,overscan:8,enabled:virtual});
 const items=virtual?v.getVirtualItems():visible.map((r,index)=>({index,key:r.id,start:0,end:0}));
 const top=virtual?(items[0]?.start||0):0,bottom=virtual?Math.max(0,v.getTotalSize()-(items[items.length-1]?.end||0)):0;
 return <><div className="table-search"><input placeholder="Поиск в таблице" aria-label="Поиск в таблице" value={query} onChange={e=>setQuery(e.target.value)}/><small>{visible.length} / {rows.length}</small></div><div className={"tablewrap"+(virtual?" virtual-table":"")} ref={scrollRef}><table><thead>{table.getHeaderGroups().map(group=><tr key={group.id}>{group.headers.map((h,i)=><th key={h.id}>{renderHeader(columns[i],i)}<button type="button" className="small subtle" title="Сортировать столбец" onClick={h.column.getToggleSortingHandler()}>{h.column.getIsSorted()==="asc"?"↑":h.column.getIsSorted()==="desc"?"↓":"↕"}</button></th>)}<th/></tr>)}</thead><tbody>{top>0&&<tr aria-hidden><td colSpan={columns.length+1} style={{height:top,padding:0,border:0}}/></tr>}{items.map(item=><tr key={visible[item.index].id} data-index={item.index} ref={virtual?v.measureElement:undefined}>{renderRow(visible[item.index].original.element)}</tr>)}{bottom>0&&<tr aria-hidden><td colSpan={columns.length+1} style={{height:bottom,padding:0,border:0}}/></tr>}</tbody></table>{!visible.length&&<p className="empty">Нет строк</p>}</div></>
}
