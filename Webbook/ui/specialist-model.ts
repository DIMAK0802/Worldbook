export type SpecialistKind="languages"|"magic"|"encyclopedia"|"research";
export const isSpecialist=(kind:string):kind is SpecialistKind=>["languages","magic","encyclopedia","research"].includes(kind);
export const kids=(node:Element,tag:string)=>Array.from(node.children).filter(x=>x.tagName===tag);
export const attr=(node:Element,key:string)=>node.getAttribute(key)||"";
export const value=(node:Element,tag:string)=>kids(node,tag)[0]?.textContent||"";
export function add(node:Element,tag:string,attrs:Record<string,string>={},text=""){const el=node.ownerDocument.createElement(tag);Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,v));el.textContent=text;node.append(el);return el}
export function set(node:Element,tag:string,text:string){const el=kids(node,tag)[0]||add(node,tag);el.textContent=text}
export const panelNamed=(d:Element,name:string)=>kids(d,"page").flatMap(p=>kids(p,"panel")).find(p=>attr(p,"name")===name);
export const schemas={
 dictionary:{page:"Словарь",name:"Словарь",columns:["Слово","Перевод","Произношение","Примечание"]},
 script:{page:"Словарь",name:"Знаки письменности",columns:["Знак","Звук","Транслитерация","Пример"]},
 spell:{page:"Заклинания",name:"Книга заклинаний",columns:["Название","Эффект","Цена","Ограничения"]},
 potion:{page:"Заклинания",name:"Зелья и реагенты",columns:["Название","Состав","Эффект","Риск"]},
 ritual:{page:"Заклинания",name:"Ритуалы",columns:["Название","Условия","Длительность","Результат"]},
 artifact:{page:"Заклинания",name:"Магические объекты",columns:["Название","Назначение","Условия","Ограничения"]}
} as const;
export type Sheet=keyof typeof schemas;
export function ensureSheet(d:Element,sheet:Sheet){
 const spec=schemas[sheet];const existing=kids(d,"page").flatMap(p=>kids(p,"panel")).find(p=>attr(p,"name")===spec.name&&attr(p,"type")==="table");if(existing)return existing;
 const page=kids(d,"page").find(p=>attr(p,"name")===spec.page)||add(d,"page",{name:spec.page});const p=add(page,"panel",{name:spec.name,type:"table",span:"12"});spec.columns.forEach(c=>add(p,"column",{},c));return p;
}
export const cell=(row:Element,i:number)=>kids(row,"cell")[i]?.textContent||"";
export function writeCell(row:Element,i:number,v:string){while(kids(row,"cell").length<=i)add(row,"cell");kids(row,"cell")[i].textContent=v}
export function transliterate(text:string,script:Element[]){const symbols=script.filter(r=>cell(r,0)).sort((a,b)=>cell(b,0).length-cell(a,0).length);let out="";for(let i=0;i<text.length;){const r=symbols.find(r=>text.startsWith(cell(r,0),i));if(r){const end=i+cell(r,0).length;const rule=kids(r,"modifier").find(m=>{const context=attr(m,"context"),pattern=attr(m,"pattern");return context==="start"?i===0:context==="end"?end===text.length:context==="before"?!!pattern&&text.startsWith(pattern,end):context==="after"?!!pattern&&text.slice(0,i).endsWith(pattern):false});out+=rule?attr(rule,"sound"):(cell(r,1)||cell(r,2)||cell(r,0));i=end}else{const c=String.fromCodePoint(text.codePointAt(i)!);out+=c;i+=c.length}}return out}

