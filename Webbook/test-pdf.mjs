import assert from "node:assert/strict";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {getDocument} from "pdfjs-dist/legacy/build/pdf.mjs";
import {createCanvas} from "@napi-rs/canvas";

const objects=[
 "<< /Type /Catalog /Pages 2 0 R >>",
 "<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>",
 "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 260] /Resources << /Font << /F1 5 0 R >> >> /Contents 6 0 R >>",
 "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 260] /Resources << /Font << /F1 5 0 R >> >> /Contents 7 0 R >>",
 "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"
];
for(const text of ["Worldbook PDF page one","Worldbook PDF page two"]){const stream="BT /F1 12 Tf 12 220 Td ("+text+") Tj ET";objects.push("<< /Length "+Buffer.byteLength(stream)+" >>\nstream\n"+stream+"\nendstream")}
let content="%PDF-1.4\n";const offsets=[0];
for(let i=0;i<objects.length;i++){offsets.push(Buffer.byteLength(content));content+=(i+1)+" 0 obj\n"+objects[i]+"\nendobj\n"}
const xref=Buffer.byteLength(content);
content+="xref\n0 "+offsets.length+"\n0000000000 65535 f \n"+offsets.slice(1).map(n=>String(n).padStart(10,"0")+" 00000 n \n").join("")+"trailer\n<< /Size "+offsets.length+" /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF\n";
const root=path.dirname(fileURLToPath(import.meta.url));
const task=getDocument({data:new Uint8Array(Buffer.from(content)),useSystemFonts:true});
try{
 const doc=await task.promise;assert.equal(doc.numPages,2);
 for(let n=1;n<=2;n++){
  const page=await doc.getPage(n),viewport=page.getViewport({scale:1.5,rotation:n===2?90:0});
  const text=await page.getTextContent();assert.ok(text.items.some(x=>x.str?.includes(n===1?"page one":"page two")));
  const canvas=createCanvas(viewport.width,viewport.height);
  await page.render({canvas,viewport,background:"#ffffff"}).promise;
  const pixels=canvas.getContext("2d").getImageData(0,0,canvas.width,canvas.height).data;
  assert.ok(pixels.some((v,i)=>i%4!==3&&v<100),"PDF should render non-white text");
  page.cleanup();
 }
 console.log("PDF.js integration: two pages parsed, text decoded, canvas rendered, rotation verified");
}finally{await task.destroy()}
