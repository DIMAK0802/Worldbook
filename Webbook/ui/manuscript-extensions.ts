import {Extension,type JSONContent} from "@tiptap/react";
import {TextStyleKit} from "@tiptap/extension-text-style";
import TextAlign from "@tiptap/extension-text-align";
import Highlight from "@tiptap/extension-highlight";
import Subscript from "@tiptap/extension-subscript";
import Superscript from "@tiptap/extension-superscript";
import {TableKit} from "@tiptap/extension-table";
import Image from "@tiptap/extension-image";

function numericAttribute(css:string,min:number,max:number,unit="px"){
 const valid=(value:unknown)=>typeof value==="number"&&Number.isFinite(value)?Math.min(max,Math.max(min,value)):null;
 return {default:null,parseHTML:(el:HTMLElement)=>{const raw=el.style.getPropertyValue(css);return raw?valid(parseFloat(raw)):null},renderHTML:(attrs:Record<string,unknown>)=>{const value=valid(attrs[css]);return value===null?{}:{style:`${css}:${value}${unit}`}}};
}
// Document-specific paragraph attributes, not merely a visual CSS preference.
const ParagraphLayout=Extension.create({name:"wbParagraphLayout",addGlobalAttributes(){return [{types:["paragraph","heading"],attributes:{
 "margin-left":numericAttribute("margin-left",0,240),"text-indent":numericAttribute("text-indent",0,120),"line-height":numericAttribute("line-height",1,3,""),"margin-top":numericAttribute("margin-top",0,96),"margin-bottom":numericAttribute("margin-bottom",0,96)
}}]}});

export const manuscriptExtensions=()=>[TextStyleKit.configure({lineHeight:false}),TextAlign.configure({types:["heading","paragraph"],alignments:["left","center","right","justify"]}),Highlight.configure({multicolor:true}),Subscript,Superscript,ParagraphLayout,TableKit.configure({table:{resizable:true}}),Image.configure({allowBase64:true,resize:{enabled:true,alwaysPreserveAspectRatio:true,minWidth:40,minHeight:40}})];

// Markdown remains the compact representation for ordinary writing. Keep the
// lossless tree only when the editor uses formatting beyond Markdown's model.
export function requiresStructuredDocument(node:JSONContent):boolean{
 if(node.type==="table"||node.type==="image")return true;
 if(node.marks?.some(m=>["textStyle","underline","highlight","subscript","superscript"].includes(m.type)))return true;
 if(["paragraph","heading"].includes(node.type||"")&&["textAlign","margin-left","text-indent","line-height","margin-top","margin-bottom"].some(k=>node.attrs?.[k]!=null))return true;
 return node.content?.some(requiresStructuredDocument)??false;
}
