import React,{useState,useRef,useEffect,useCallback} from "react";
import {createPortal} from "react-dom";
import {useFloating,autoUpdate,offset,flip,shift,size} from "@floating-ui/react-dom";
import {UnstyledButton} from "@mantine/core";
import {motion,useReducedMotion} from "motion/react";
import {Command} from "cmdk";
export type Choice={value:string,label:string};
export function OptionPopup({anchor,options,value,label,onSelect,onClose,custom=false}:{anchor:HTMLElement,options:Choice[],value:string,label:string,onSelect:(v:string)=>void,onClose:()=>void,custom?:boolean}){
 const reduced=useReducedMotion();const [query,setQuery]=useState("");const popup=useRef<HTMLDivElement>(null),searchRef=useRef<HTMLInputElement>(null),list=useRef<HTMLDivElement>(null);
 const {refs,floatingStyles}=useFloating({elements:{reference:anchor},strategy:"fixed",placement:"bottom-start",whileElementsMounted:autoUpdate,middleware:[offset(5),flip({padding:8}),shift({padding:8}),size({padding:8,apply({availableHeight,availableWidth,rects,elements}){Object.assign(elements.floating.style,{width:Math.min(Math.max(rects.reference.width,240),availableWidth)+"px",maxHeight:Math.max(50,Math.min(320,availableHeight))+"px"})}})]});
 const restoreFocus=()=>anchor.querySelector<HTMLElement>("button")?.focus({preventScroll:true});
 useEffect(()=>{searchRef.current?.focus({preventScroll:true});const outside=(e:Event)=>{const node=e.target;if(node instanceof Node&&!anchor.contains(node)&&!popup.current?.contains(node))onClose()};const scroll=(e:Event)=>{if(e.target instanceof Node&&popup.current?.contains(e.target))return;onClose()};const resize=()=>onClose();document.addEventListener("pointerdown",outside);document.addEventListener("focusin",outside);document.addEventListener("scroll",scroll,true);window.addEventListener("resize",resize);return()=>{document.removeEventListener("pointerdown",outside);document.removeEventListener("focusin",outside);document.removeEventListener("scroll",scroll,true);window.removeEventListener("resize",resize)}},[anchor,onClose]);
 const popupRef=useCallback((el:HTMLDivElement|null)=>{popup.current=el;refs.setFloating(el)},[refs.setFloating]);
 const matching=options.filter(x=>x.label.toLowerCase().includes(query.trim().toLowerCase()));
 const select=(v:string)=>{onSelect(v);onClose();restoreFocus()};
 return createPortal(<motion.div initial={reduced?false:{opacity:0}} animate={{opacity:1}} ref={popupRef} className="option-popup" role="dialog" aria-label={label} style={floatingStyles} onKeyDownCapture={e=>{
 // The popup is portalled outside the normal tab order; return to its trigger before letting Tab advance.
 if(e.key==="Tab"){restoreFocus();onClose()}
 else if(e.key==="Escape"){e.preventDefault();e.stopPropagation();restoreFocus();onClose()}
 }}>
 <Command className="option-command" label={label} shouldFilter={false} loop disablePointerSelection>
  <div className="option-search"><Command.Input ref={searchRef} value={query} aria-label="Поиск варианта" placeholder="Поиск варианта" onValueChange={v=>{setQuery(v);if(list.current)list.current.scrollTop=0}}/></div>
  <Command.List className="option-scroll" ref={list} aria-label={label}>{matching.map((x,i)=><Command.Item key={x.value} value={"option-"+i+"-"+x.value} onSelect={()=>select(x.value)}><span className="option-check">{value===x.value?"✓":""}</span><span>{x.label}</span></Command.Item>)}{custom&&query.trim()&&!options.some(x=>x.value===query.trim())&&<Command.Item value="custom-value" onSelect={()=>select(query.trim())}>+ Использовать «{query.trim()}»</Command.Item>}{custom&&<Command.Item value="clear-value" onSelect={()=>select("")}>Очистить</Command.Item>}{!matching.length&&!custom&&<div className="option-empty">Нет вариантов</div>}</Command.List>
 </Command></motion.div>,anchor.closest<HTMLElement>("[data-worldbook-dialog]")||document.body)
}
export function ChoiceField({options,value,change,label}:{options:Choice[],value:string,change:(v:string)=>void,label:string}){
 const [open,setOpen]=useState(false),host=useRef<HTMLDivElement>(null);const close=React.useCallback(()=>setOpen(false),[]);
 return <div className="choice-field" ref={host}><UnstyledButton type="button" className="choice-trigger" aria-label={label} aria-haspopup="dialog" aria-expanded={open} onClick={()=>setOpen(x=>!x)}><span>{options.find(x=>x.value===value)?.label||"Выбрать…"}</span><span>⌄</span></UnstyledButton>{open&&host.current&&<OptionPopup anchor={host.current} options={options} value={value} label={label} onSelect={change} onClose={close}/>}</div>
}
