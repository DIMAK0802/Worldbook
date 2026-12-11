import React,{useEffect,useRef,useState} from "react";
import {useEditorState,type Editor} from "@tiptap/react";
import {ArrowDown,ArrowUp,X,Search} from "lucide-react";

export function ChapterFind({editor,close}:{editor:Editor,close:()=>void}){
 const [term,setTerm]=useState(""),[replacement,setReplacement]=useState("");const input=useRef<HTMLInputElement>(null);
 const state=useEditorState({editor,selector:({editor:e})=>({count:e.storage.findAndReplace.results.length,index:e.storage.findAndReplace.currentIndex,caseSensitive:e.storage.findAndReplace.caseSensitive,wholeWord:e.storage.findAndReplace.wholeWord})});
 useEffect(()=>{input.current?.focus();return()=>{if(!editor.isDestroyed)editor.commands.clearSearch()}},[editor]);
 function reveal(){requestAnimationFrame(()=>editor.view.dom.querySelector('.find-and-replace-result-current')?.scrollIntoView({block:"nearest",behavior:"auto"}))}
 function next(back=false){if(back)editor.commands.goToPreviousResult();else editor.commands.goToNextResult();reveal()}
 return <div className="wb-chapter-find" role="search" aria-label="Поиск и замена в главе" onKeyDown={e=>{if(e.key==="Escape"){e.stopPropagation();close()}}}>
  <div className="wb-chapter-find-row"><Search size={16}/><input ref={input} aria-label="Найти в главе" value={term} spellCheck={false} onChange={e=>{setTerm(e.target.value);editor.commands.setSearchTerm(e.target.value)}} onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();next(e.shiftKey)}}} placeholder="Найти в главе…"/><output aria-label="Совпадения">{state?.count?(state.index??0)+1+" / "+state.count:"0 / 0"}</output><button aria-label="Предыдущее совпадение" onClick={()=>next(true)} disabled={!state?.count}><ArrowUp size={15}/></button><button aria-label="Следующее совпадение" onClick={()=>next()} disabled={!state?.count}><ArrowDown size={15}/></button><button aria-label="Закрыть поиск" onClick={close}><X size={15}/></button></div>
  <div className="wb-chapter-find-row"><label><input type="checkbox" checked={state?.caseSensitive||false} onChange={e=>editor.commands.setCaseSensitive(e.target.checked)}/> Учитывать регистр</label><label><input type="checkbox" checked={state?.wholeWord||false} onChange={e=>editor.commands.setWholeWord(e.target.checked)}/> Целые слова</label></div>
  {editor.isEditable&&<div className="wb-chapter-find-row"><input aria-label="Заменить на" spellCheck={false} value={replacement} onChange={e=>{setReplacement(e.target.value);editor.commands.setReplaceTerm(e.target.value)}} placeholder="Заменить на…"/><button disabled={!state?.count} onClick={()=>{editor.commands.replace();reveal()}}>Заменить</button><button disabled={!state?.count} onClick={()=>editor.commands.replaceAll()}>Заменить все</button></div>}
 </div>
}

export function ChapterContents({editor}:{editor:Editor|null}){
 const headings=useEditorState({editor,selector:({editor:e})=>{const result:{pos:number;level:number;label:string}[]=[];e?.state.doc.descendants((node,pos)=>{if(node.type.name==="heading")result.push({pos,level:node.attrs.level,label:node.textContent||"Без названия"})});return result}})||[];
 return <div className="wb-manuscript-contents">{headings.length?headings.map(h=><button key={h.pos} style={{paddingInlineStart:7+Math.min(4,h.level-1)*11}} title={h.label} onClick={()=>{if(!editor)return;const node=editor.view.nodeDOM(h.pos);if(node instanceof HTMLElement)node.scrollIntoView({block:"start",behavior:"auto"})}}>{h.label}</button>):<p>Добавьте заголовки в тексте, чтобы переходить к нужным фрагментам.</p>}</div>
}
