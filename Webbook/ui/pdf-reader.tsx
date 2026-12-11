/// <reference types="vite/client" />
import React,{useEffect,useRef,useState} from "react";
import {ChevronLeft,ChevronRight,Maximize2,Minus,Plus,RotateCw} from "lucide-react";
import {GlobalWorkerOptions,getDocument,type PDFDocumentProxy,type RenderTask} from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import rendererUrl from "pdfjs-dist/build/pdf.renderer.min.mjs?url";
import {kids,attr,add} from "./specialist-model";
GlobalWorkerOptions.workerSrc=workerUrl;
GlobalWorkerOptions.rendererSrc=rendererUrl;
const assets=(folder:string)=>new URL("pdf-assets/"+folder+"/",document.baseURI).href;
const errorMessage=(e:unknown)=>e instanceof Error?e.message:String(e);

export function PdfReader({data,source,change}:{data:string,source:Element,change:(render?:boolean)=>void}){
 const [pdf,setPdf]=useState<PDFDocumentProxy|null>(null),[page,setPage]=useState(1),[zoom,setZoom]=useState(100),[fit,setFit]=useState(true),[rotation,setRotation]=useState(0),[dark,setDark]=useState(true);
 const [error,setError]=useState(""),[busy,setBusy]=useState(true),[width,setWidth]=useState(600),[pageInput,setPageInput]=useState("1"),[password,setPassword]=useState(""),[passwordPrompt,setPasswordPrompt]=useState(false),[showNotes,setShowNotes]=useState(true);
 const passwordCallback=useRef<((password:string)=>void)|null>(null),host=useRef<HTMLDivElement>(null),scroll=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const el=scroll.current;if(!el)return;
  const measure=()=>setWidth(Math.max(100,el.clientWidth-28));measure();const observer=new ResizeObserver(measure);observer.observe(el);return()=>observer.disconnect();
 },[]);
 useEffect(()=>{
  let disposed=false;setPdf(null);setError("");setBusy(true);setPage(1);setPageInput("1");setPasswordPrompt(false);setPassword("");passwordCallback.current=null;
  let task:ReturnType<typeof getDocument>|undefined;
  try{
   const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
   task=getDocument({data:bytes,cMapUrl:assets("cmaps"),cMapPacked:true,standardFontDataUrl:assets("standard_fonts"),iccUrl:assets("iccs"),wasmUrl:assets("wasm"),enableXfa:false,enableHWA:false,canvasMaxAreaInBytes:64*1024*1024});
   task.onPassword=(update)=>{if(!disposed){passwordCallback.current=update;setPasswordPrompt(true);setBusy(false)}};
   task.promise.then(doc=>{if(!disposed){setPdf(doc);setPasswordPrompt(false);setBusy(false)}}).catch(e=>{if(!disposed){setError(errorMessage(e));setBusy(false)}});
  }catch(e){setError(errorMessage(e));setBusy(false)}
  return()=>{disposed=true;passwordCallback.current=null;void task?.destroy().catch(()=>{})};
 },[data]);
 useEffect(()=>{
  if(!pdf||!host.current)return;
  const container=host.current;let disposed=false;let task:RenderTask|undefined;let renderedPage:Awaited<ReturnType<PDFDocumentProxy["getPage"]>>|undefined;
  const canvas=document.createElement("canvas");canvas.setAttribute("role","img");canvas.setAttribute("aria-label","Страница "+page+" PDF");container.replaceChildren(canvas);setBusy(true);setError("");
  async function render(){
   try{
    renderedPage=await pdf!.getPage(page);if(disposed)return;
    const turn=(renderedPage.rotate+rotation)%360,base=renderedPage.getViewport({scale:1,rotation:turn}),scale=fit?Math.min(4,width/base.width):zoom/100;
    const viewport=renderedPage.getViewport({scale,rotation:turn});
    const ratio=Math.min(window.devicePixelRatio||1,2,Math.sqrt(12000000/(viewport.width*viewport.height)),8192/Math.max(viewport.width,viewport.height));
    canvas.width=Math.max(1,Math.floor(viewport.width*ratio));canvas.height=Math.max(1,Math.floor(viewport.height*ratio));
    canvas.style.width=Math.floor(viewport.width)+"px";canvas.style.height=Math.floor(viewport.height)+"px";
    task=renderedPage.render({canvas,viewport,transform:[ratio,0,0,ratio,0,0],background:dark?"#24272e":"#ffffff",pageColors:dark?{background:"#24272e",foreground:"#e7e9ec"}:undefined});
    await task.promise;if(!disposed)setBusy(false);
   }catch(e){if(!disposed){setError(errorMessage(e));setBusy(false)}}
  }
  void render();
  return()=>{disposed=true;task?.cancel();if(task)void task.promise.catch(()=>{}).finally(()=>renderedPage?.cleanup());else renderedPage?.cleanup();canvas.remove();canvas.width=0;canvas.height=0};
 },[pdf,page,zoom,fit,rotation,dark,width]);
 function go(n:number){if(!pdf||!Number.isFinite(n))return;const next=Math.max(1,Math.min(pdf.numPages,Math.trunc(n)));setPage(next);setPageInput(String(next));scroll.current?.scrollTo(0,0)}
 function scale(delta:number){setFit(false);setZoom(z=>Math.min(300,Math.max(25,z+delta)))}
 const note=kids(source,"pageNote").find(n=>attr(n,"page")===String(page));
 const notes=kids(source,"pageNote").filter(n=>n.textContent?.trim()).sort((a,b)=>Number(attr(a,"page"))-Number(attr(b,"page")));
 return <section className="pdf-reader" aria-label="Просмотр PDF">
  <div className="pdf-toolbar"><button title="Предыдущая страница" disabled={!pdf||page<=1} onClick={()=>go(page-1)}><ChevronLeft size={17}/></button><form className="pdf-page-form" onSubmit={e=>{e.preventDefault();go(Number(pageInput));}}><input aria-label="Номер страницы" inputMode="numeric" value={pageInput} onChange={e=>setPageInput(e.target.value)} onBlur={()=>go(Number(pageInput)||page)} disabled={!pdf}/><span>/ {pdf?.numPages||"—"}</span></form><button title="Следующая страница" disabled={!pdf||page>=pdf.numPages} onClick={()=>go(page+1)}><ChevronRight size={17}/></button><span className="pdf-separator"/><button title="Уменьшить" disabled={!pdf} onClick={()=>scale(-25)}><Minus size={17}/></button><small>{fit?"По ширине":zoom+"%"}</small><button title="Увеличить" disabled={!pdf} onClick={()=>scale(25)}><Plus size={17}/></button><button title="Подогнать по ширине" className={fit?"selected":""} onClick={()=>setFit(true)}><Maximize2 size={15}/></button><button title="Повернуть страницу" onClick={()=>setRotation(r=>(r+90)%360)}><RotateCw size={15}/></button><button className={dark?"selected":""} onClick={()=>setDark(v=>!v)}>{dark?"Тёмный лист":"Оригинал"}</button><button className={showNotes?"selected":""} onClick={()=>setShowNotes(v=>!v)}>Заметки</button></div>
  <div className="pdf-scroll" ref={scroll} tabIndex={0} onKeyDown={e=>{if(e.key==="PageDown"||e.key==="PageUp"){e.preventDefault();go(page+(e.key==="PageDown"?1:-1))}}}>
   {passwordPrompt&&<form className="pdf-password" onSubmit={e=>{e.preventDefault();passwordCallback.current?.(password);setPasswordPrompt(false);setBusy(true);setPassword("")}}><p>PDF защищён паролем.</p><input type="password" aria-label="Пароль PDF" value={password} onChange={e=>setPassword(e.target.value)}/><button type="submit" className="primary">Открыть</button></form>}
   {error&&<div className="pdf-error" role="alert">Не удалось отобразить PDF: {error}</div>}
   {busy&&<div className="pdf-status" role="status">Загрузка страницы…</div>}
   <div className="pdf-canvas" ref={host}/>
  </div>
  {showNotes&&pdf&&<div className="pdf-notes"><label className="special-field">Заметка к странице {page}<textarea key={page} rows={3} placeholder="Что важно на этой странице?" value={note?.textContent||""} onChange={e=>{const target=note||add(source,"pageNote",{page:String(page)});target.textContent=e.target.value;change()}}/></label>{notes.length>0&&<div className="pdf-note-index"><small>Страницы с заметками:</small>{notes.map(n=><button key={attr(n,"page")} className={Number(attr(n,"page"))===page?"selected":""} title={n.textContent||""} onClick={()=>go(Number(attr(n,"page")))}>{attr(n,"page")}</button>)}</div>}</div>}
 </section>
}
