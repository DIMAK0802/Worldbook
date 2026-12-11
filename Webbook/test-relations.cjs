const fs=require('fs'),ts=require('typescript'),assert=require('assert');
const src=fs.readFileSync('src.tsx','utf8');
const c=src.slice(src.indexOf('type RelationType='),src.indexOf('function relationPanel('));
const js=ts.transpileModule(c,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
const api=new Function('attr','children',js+';return {kindOf,standardRelations,dashFor,relationTypes};')((x,k)=>x.attrs?.[k]||'',()=>[]);
const link=(kind,label,explicit=false)=>({attrs:{kind,typeExplicit:explicit?'1':''},textContent:label});
assert.equal(api.standardRelations.length,15);
assert.equal(api.kindOf(link('','мать'),api.standardRelations),'parent');
assert.equal(api.kindOf(link('family','брат'),api.standardRelations),'sibling');
assert.equal(api.kindOf(link('other','враг',true),api.standardRelations),'other');
assert.equal(api.kindOf(link('friend','соперник',true),api.standardRelations),'friend');
assert.equal(api.dashFor('dot'),'2 7');
console.log('Relationship tests: 6 passed');
const handlerCode=src.slice(src.indexOf(" function saveEdge("),src.indexOf(" const selectedType="));
function runCreation(overrides={}){
 const people=[{attrs:{id:"a"},dossier:{}},{attrs:{id:"b"},dossier:{}}],created=[],state={};
 const ctx={people,root:{},attr:(el,k)=>el.attrs?.[k]||"",children:()=>[],child:()=>null,profile:p=>p.dossier,
 relationPanel:d=>d,create:(parent,tag,attrs,textContent)=>{const result={parent,tag,attrs,textContent};created.push(result);return result},
 typeById:k=>({label:k,family:k==="parent"}),setAdding:v=>state.adding=v,setSelectedEdge:v=>state.selected=v,
 focus:"",kindFilter:"",period:"",family:false,adding:false,setFocus:v=>state.focus=v,setKindFilter:v=>state.kindFilter=v,setPeriod:v=>state.period=v,setFamily:v=>state.family=v,
 changed:()=>state.changed=true,from:"a",target:"b",kind:"friend",sourceVersion:"",newLabel:"",newPeriod:"",newDirection:"both",setFrom:v=>state.from=v,setTarget:v=>state.target=v,setSourceVersion:v=>state.sourceVersion=v,...overrides};
 ctx.available=overrides.available||ctx.people; const code=ts.transpileModule(handlerCode,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
 const api=new Function(...Object.keys(ctx),code+";return {saveEdge,addEdge,connectCards}")( ...Object.values(ctx));
 return {api,created,state};
}
let test=runCreation();test.api.connectCards("a","b");assert.equal(test.created.length,1);assert.equal(test.created[0].attrs.target,"b");assert.equal(test.created[0].attrs.kind,"friend");assert.equal(test.state.changed,true);
test=runCreation();test.api.addEdge();assert.equal(test.created.length,1);assert.equal(test.state.selected,test.created[0]);
test=runCreation();test.api.connectCards("a","a");assert.equal(test.created.length,0);
test=runCreation({adding:true});test.api.connectCards("a","b");assert.equal(test.state.target,"b");assert.equal(test.created.length,0);
test=runCreation({family:true});test.api.connectCards("a","b");assert.equal(test.created[0].attrs.kind,"parent");
test=runCreation({kindFilter:"enemy",kind:"friend"});test.api.addEdge();assert.equal(test.state.kindFilter,"");
test=runCreation({available:[{id:"a"}]});test.api.connectCards("a","b");assert.equal(test.created.length,0); console.log("Graph creation tests: 12 passed");
