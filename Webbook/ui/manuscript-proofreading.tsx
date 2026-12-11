import React,{useEffect,useLayoutEffect,useMemo,useRef,useState} from "react";
import {createPortal} from "react-dom";
import {Extension,type Editor} from "@tiptap/react";
import {Plugin,PluginKey} from "@tiptap/pm/state";
import {Decoration,DecorationSet} from "@tiptap/pm/view";
import type {Node as PMNode} from "@tiptap/pm/model";
import {SpellCheck,ChevronRight,X} from "lucide-react";
import {projectProofreadingDictionary} from "./project-proofreading";

type Match={from:number;to:number;message:string;rule:string;spelling:boolean;style?:boolean;replacements:string[]};
type Issue=Match&{text:string};
type ProofPopup={issue:Issue;x:number;y:number};
type Part={text:string;start:number};
const key=new PluginKey<DecorationSet>("wbProofreading");
export const ManuscriptProofreading=Extension.create({
 name:"wbProofreading",
 addProseMirrorPlugins(){return [new Plugin({
  key,state:{init:()=>DecorationSet.empty,apply:(tr,set)=>{
   const next=tr.getMeta(key) as Issue[]|undefined;
   if(next)return DecorationSet.create(tr.doc,next.map(issue=>Decoration.inline(issue.from,issue.to,{class:issue.spelling?"wb-proof-spelling":issue.style?"wb-proof-style":"wb-proof-grammar","data-wb-proof":""},{issue})));
   return tr.docChanged?set.map(tr.mapping,tr.doc):set;
  }},
  props:{decorations:state=>key.getState(state)}
 })]}
});

function parts(doc:PMNode):Part[]{
 const out:Part[]=[];
 doc.descendants((node,pos)=>{
  if(!node.isTextblock)return;
  if(node.type.name==="codeBlock")return false;
  const text=node.textBetween(0,node.content.size,"",leaf=>leaf.type.name==="hardBreak"?"\n":"\uFFFC");
  for(let start=0;start<text.length;){
   let end=Math.min(text.length,start+4000);
   if(end<text.length){
    const cut=text.lastIndexOf(" ",end);
    if(cut>start+1000)end=cut+1;
    if(/[\uD800-\uDBFF]/.test(text[end-1]))end--;
   }
   const value=text.slice(start,end);
   if(/[А-Яа-яЁё]/.test(value))out.push({text:value,start:pos+1+start});
   start=end;
  }
  return false;
 });
 return out;
}
const personalKey="worldbook-proofreading-words";
function readPersonal():Set<string>{
 try{const values=JSON.parse(localStorage.getItem(personalKey)||"[]");return new Set(Array.isArray(values)?values.filter((v):v is string=>typeof v==="string"):[])}catch{return new Set()}
}
const wordKey=(text:string)=>text.trim().toLocaleLowerCase("ru");
async function check(paragraphs:string[]):Promise<Match[][]>{
 const bridge=(window as Window&{__TAURI__?:{core:{invoke:(command:string,args:unknown)=>Promise<Match[][]>}}}).__TAURI__?.core;
 if(!bridge)throw Error("LanguageTool работает в настольном приложении.");
 return bridge.invoke("check_manuscript",{paragraphs});
}

export function useManuscriptProofreading(editor:Editor|null,active:boolean,projectNames:string[]=[]){
 // Parent rerenders on every keystroke; the dictionary depends on the names,
 // not array identity or manuscript text, and never enters the personal store.
 const namesKey=JSON.stringify([...new Set(projectNames)].sort());
 const projectWords=useMemo(()=>projectProofreadingDictionary(JSON.parse(namesKey)),[namesKey]);
 const [enabled,setEnabled]=useState(()=>localStorage.getItem("worldbook-proofreading")!=="off");
 const [styleEnabled,setStyleEnabled]=useState(()=>localStorage.getItem("worldbook-proofreading-style")!=="off");
 const [open,setOpen]=useState(false),[status,setStatus]=useState<"idle"|"checking"|"ready"|"error">("idle"),[error,setError]=useState("");
 const [issues,setIssues]=useState<Issue[]>([]),[selected,setSelected]=useState<Issue|null>(null),[refresh,setRefresh]=useState(0);
 const [popup,setPopup]=useState<ProofPopup|null>(null);
 const popupRef=useRef<HTMLDivElement>(null);
 const cache=useRef(new Map<string,Match[]>()),personal=useRef(readPersonal());
 const run=useRef(0);
 const clear=()=>{if(editor&&!editor.isDestroyed&&key.getState(editor.state))editor.view.dispatch(editor.state.tr.setMeta(key,[]).setMeta("addToHistory",false))};
 useEffect(()=>{
  if(!editor||!active||!enabled){run.current++;clear();setIssues([]);setSelected(null);setPopup(null);setStatus("idle");return}
  let timer:ReturnType<typeof setTimeout>,disposed=false;
  const schedule=()=>{
   const id=++run.current;
   clearTimeout(timer);setSelected(null);setPopup(null);setStatus("checking");
   timer=setTimeout(async()=>{
    const doc=editor.state.doc,segments=parts(doc);
    const current=()=>!disposed&&!editor.isDestroyed&&run.current===id&&editor.state.doc===doc;
    const missing=[...new Set(segments.map(p=>p.text))].filter(text=>!cache.current.has(text));
    try{
     for(let start=0;start<missing.length;start+=8){
      if(!current())return;
      const batch=missing.slice(start,start+8),results=await check(batch);
      if(results.length!==batch.length)throw Error("Некорректный ответ LanguageTool.");
      batch.forEach((text,i)=>cache.current.set(text,results[i]));
     }
     if(!current())return;
     const next=segments.flatMap(part=>(cache.current.get(part.text)||[]).flatMap(m=>{
      if(!Number.isInteger(m.from)||!Number.isInteger(m.to)||m.from<0||m.to<=m.from||m.to>part.text.length)return [];
      const text=part.text.slice(m.from,m.to);
      if((m.style&&!styleEnabled)||(m.spelling&&personal.current.has(wordKey(text)))||((m.spelling||m.style)&&projectWords.contains(text)))return [];
      return [{...m,text,from:part.start+m.from,to:part.start+m.to}];
     })).sort((a,b)=>a.from-b.from||a.to-b.to);
     if(cache.current.size>1500)cache.current.clear();
     editor.view.dispatch(editor.state.tr.setMeta(key,next).setMeta("addToHistory",false));
     setIssues(next);setStatus("ready");setError("");
    }catch(e){if(current()){clear();setIssues([]);setStatus("error");setError(String(e instanceof Error?e.message:e))}}
   },450);
  };
  schedule();editor.on("update",schedule);
  return()=>{disposed=true;++run.current;clearTimeout(timer);editor.off("update",schedule);clear()};
 },[editor,active,enabled,styleEnabled,refresh,projectWords]);
 useEffect(()=>{
  if(!editor||!active||!enabled)return;
  const handler=(event:MouseEvent)=>{
   const target=(event.target as HTMLElement)?.closest?.("[data-wb-proof]");
   if(!target)return;
   const pos=editor.view.posAtDOM(target,0),decoration=key.getState(editor.state)?.find(pos,pos).find(d=>d.from<=pos&&d.to>=pos);
   if(!decoration)return;
   const issue={...decoration.spec.issue,from:decoration.from,to:decoration.to} as Issue;
   if(editor.state.doc.textBetween(issue.from,issue.to)!==issue.text)return;
   event.preventDefault();setPopup({issue,x:event.clientX,y:event.clientY});
  };
  const dom=editor.view.dom;dom.addEventListener("contextmenu",handler);
  return()=>dom.removeEventListener("contextmenu",handler);
 },[editor,active,enabled]);
 useLayoutEffect(()=>{
  const el=popupRef.current;
  if(!popup||!el)return;
  const rect=el.getBoundingClientRect(),gap=8;
  el.style.left=Math.max(gap,Math.min(popup.x-12,window.innerWidth-rect.width-gap))+"px";
  const above=popup.y-rect.height-gap;
  el.style.top=Math.max(gap,Math.min(above>=gap?above:popup.y+gap,window.innerHeight-rect.height-gap))+"px";
  el.focus({preventScroll:true});
 },[popup]);
 useEffect(()=>{
  if(!popup)return;
  const close=()=>setPopup(null);
  const outside=(e:Event)=>{if(e.target instanceof Node&&!popupRef.current?.contains(e.target))close()};
  const escape=(e:KeyboardEvent)=>{if(e.key==="Escape"){e.preventDefault();e.stopPropagation();close();editor?.view.focus()}};
  document.addEventListener("pointerdown",outside);
  document.addEventListener("scroll",outside,true);
  document.addEventListener("keydown",escape,true);
  window.addEventListener("resize",close);
  return()=>{document.removeEventListener("pointerdown",outside);document.removeEventListener("scroll",outside,true);document.removeEventListener("keydown",escape,true);window.removeEventListener("resize",close)};
 },[popup,editor]);
 const toggle=()=>{setEnabled(v=>{localStorage.setItem("worldbook-proofreading",v?"off":"on");return !v})};
 const toggleStyle=()=>{setStyleEnabled(v=>{localStorage.setItem("worldbook-proofreading-style",v?"off":"on");return !v})};
 const next=()=>{
  if(!editor||status!=="ready"||!issues.length)return;
  const issue=issues.find(x=>x.from>=(selected?.to??editor.state.selection.from))??issues[0];
  setSelected(issue);editor.chain().focus().setTextSelection({from:issue.from,to:issue.to}).scrollIntoView().run();
 };
 function replace(issue:Issue,value:string){
  if(!editor||status!=="ready")return;
  const {from,to,text}=issue;
  if(editor.state.doc.textBetween(from,to)!==text){setSelected(null);setPopup(null);return}
  setPopup(null);editor.view.dispatch(editor.state.tr.insertText(value,from,to).scrollIntoView());editor.view.focus();setSelected(null);
 }
 function remember(issue:Issue){
  if(!issue.spelling)return;
  personal.current.add(wordKey(issue.text));localStorage.setItem(personalKey,JSON.stringify([...personal.current]));setSelected(null);setPopup(null);setRefresh(v=>v+1);editor?.view.focus();
 }
 const category=(issue:Issue)=>issue.spelling?"Орфография":issue.style?"Стиль":"Грамматика и пунктуация";
 const control=active?<button type="button" title="Правописание, грамматика и стиль" aria-label="Проверка текста" aria-pressed={open} className={open?"selected":""} onClick={()=>setOpen(v=>!v)}><SpellCheck size={16}/>{enabled&&status==="ready"&&<span className="wb-proof-badge">{issues.length}</span>}</button>:null;
 const panel=active&&open?<section className="wb-proof-panel" aria-label="Проверка текста">
  <div className="wb-proof-head"><strong>Проверка текста</strong><span role="status">{!enabled?"Отключена":status==="checking"?"Проверка…":status==="error"?error:status==="ready"?(issues.length?"Замечаний: "+issues.length+(styleEnabled?" · стиль: "+issues.filter(i=>i.style).length:""):"Ошибок не найдено"):"Готово к проверке"}</span><button onClick={toggle}>{enabled?"Отключить":"Включить"}</button>{enabled&&<button aria-pressed={styleEnabled} className={styleEnabled?"selected":""} onClick={toggleStyle} title="Замечания к нейтральной литературной норме; можно отключить для авторской речи">Литературный стиль</button>}{enabled&&status==="error"&&<button onClick={()=>setRefresh(v=>v+1)}>Повторить</button>}<button onClick={next} disabled={!enabled||status!=="ready"||!issues.length}>Следующая <ChevronRight size={14}/></button><button aria-label="Закрыть проверку текста" onClick={()=>setOpen(false)}><X size={14}/></button></div>
  {enabled&&selected&&<div className="wb-proof-detail"><strong>{selected.text} <small>· {category(selected)}</small></strong><span>{selected.message}</span><div className="wb-proof-suggestions">{selected.replacements.map((s,i)=><button key={i} title="Применить исправление" onClick={()=>replace(selected,s)}>{s||"Удалить"}</button>)}{selected.spelling&&<button onClick={()=>remember(selected)}>В словарь</button>}<button onClick={next}>Пропустить</button></div></div>}
  {enabled&&!selected&&status==="ready"&&issues.length>0&&<small>Выберите «Следующая» или щёлкните правой кнопкой по подчёркнутому фрагменту.</small>}
 </section>:null;
 const menu=active&&enabled&&popup?createPortal(<div ref={popupRef} className="wb-proof-popup option-popup" role="dialog" aria-label="Исправление текста" tabIndex={-1} style={{left:0,top:0}}>
  <header><div><small>{category(popup.issue)}</small><strong>{popup.issue.text}</strong></div><button aria-label="Закрыть исправление" onClick={()=>setPopup(null)}><X size={15}/></button></header>
  <p>{popup.issue.message}</p>
  <div className="wb-proof-popup-options">
   {popup.issue.replacements.length>0?popup.issue.replacements.map((value,i)=><button key={i} onClick={()=>replace(popup.issue,value)}>{value||"Удалить"}</button>):<small>Нет готовых вариантов</small>}
  </div>
  <footer>{popup.issue.spelling&&<button onClick={()=>remember(popup.issue)}>Добавить в словарь</button>}<button onClick={()=>{setPopup(null);editor?.view.focus()}}>Пропустить</button></footer>
 </div>,document.body):null;
 return {control,panel:<>{panel}{menu}</>};
}
