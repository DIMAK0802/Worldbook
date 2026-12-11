const fs=require('fs'),path=require('path'),Module=require('module'),ts=require('typescript'),assert=require('node:assert/strict');
const React=require('react'),{renderToStaticMarkup:renderRaw}=require('react-dom/server');
const {MantineProvider}=require("@mantine/core");const renderToStaticMarkup=el=>renderRaw(React.createElement(MantineProvider,{forceColorScheme:"dark"},el));
function load(file){
 const filename=path.resolve(file),m=new Module(filename,module);m.filename=filename;m.paths=module.paths;
 m._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,esModuleInterop:true,target:ts.ScriptTarget.ES2022}}).outputText,filename);
 return m.exports;
}
const {Icon}=load('ui/icons.tsx'),{ChoiceField}=load('ui/choices.tsx');
const icon=renderToStaticMarkup(React.createElement(Icon,{name:'search'}));
assert.match(icon,/<svg/);assert.match(icon,/aria-hidden="true"/);
const choices=renderToStaticMarkup(React.createElement(ChoiceField,{options:[{value:'a',label:'First'},{value:'b',label:'Second'}],value:'b',change:()=>{},label:'Example'}));
assert.match(choices,/Second/);assert.match(choices,/aria-expanded="false"/);assert.match(choices,/aria-haspopup="dialog"/);
console.log('UI render tests: 5 passed');
require.extensions[".ts"]=(m,file)=>m._compile(ts.transpileModule(fs.readFileSync(file,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,file);
const {ProjectNavigation}=load('ui/project-navigation.tsx');
const nav=renderToStaticMarkup(React.createElement(ProjectNavigation,{active:'timeline',onSelect:()=>{}}));
assert.match(nav,/class="project-navigation"/);
assert.equal((nav.match(/<button/g)||[]).length,22);assert.match(nav,/aria-label="Карты"/);assert.match(nav,/aria-label="Рукописи"/);
assert.equal((nav.match(/aria-current="page"/g)||[]).length,1);
assert.match(nav,/aria-label="Хронология"[^>]*aria-current="page"/);
console.log('Project navigation tests: 5 passed');

const {catalogSpecs,createCatalogDossier,recordKind,isCatalogKind,addCatalogTables,missingCatalogTables}=require("./ui/catalog-model.ts");
assert.equal(Object.keys(catalogSpecs).length,12);
const fakeDoc={createElement(tag){return {tagName:tag,ownerDocument:fakeDoc,children:[],attrs:{},textContent:"",setAttribute(k,v){this.attrs[k]=v},getAttribute(k){return this.attrs[k]??null},append(el){this.children.push(el)}}}};
for(const kind of Object.keys(catalogSpecs)){
 const entity=fakeDoc.createElement("entity");entity.setAttribute("kind",kind);
 const d=createCatalogDossier(entity,kind,"Example");
 assert.equal(recordKind(entity),kind);assert.ok(isCatalogKind(kind));
 assert.ok(d.children.length>=2);
 const panels=d.children.flatMap(p=>p.children);
 for(const type of ["attributes","text","images","links"])assert.ok(panels.some(p=>p.attrs.type===type),kind+" "+type);
 assert.equal(panels[0].children[0].textContent,"Example");
 assert.ok(panels.some(p=>p.attrs.type==="table"),kind); assert.equal(missingCatalogTables(d,kind).length,0); const before=panels.length; addCatalogTables(d,kind); assert.equal(d.children.flatMap(p=>p.children).length,before);
}
const catNav=renderToStaticMarkup(React.createElement(ProjectNavigation,{active:"species",onSelect:()=>{}}));
assert.match(catNav,/aria-current="page"/);assert.ok(catNav.includes(catalogSpecs.species.label));
console.log("Catalog module defaults and navigation tests passed");
const integratedNav=renderToStaticMarkup(React.createElement(ProjectNavigation,{active:"species",activeKind:"species",counts:{species:3},recordTree:React.createElement("div",null,"Test record"),onSelect:()=>{},onCreate:()=>{}}));
assert.match(integratedNav,/Test record/);assert.match(integratedNav,/aria-expanded="true"/);assert.ok(integratedNav.includes("<small>3</small>"));
console.log("Integrated explorer and non-destructive catalog upgrades passed");
const sp=require("./ui/specialist-model.ts");
const languageDossier=createCatalogDossier(fakeDoc.createElement("entity"),"languages","Example");
const dictionary=sp.ensureSheet(languageDossier,"dictionary");
const oldRow=sp.add(dictionary,"row");sp.writeCell(oldRow,0,"Existing word");sp.writeCell(oldRow,1,"Existing translation");
assert.strictEqual(sp.ensureSheet(languageDossier,"dictionary"),dictionary);
assert.equal(sp.cell(sp.kids(dictionary,"row")[0],1),"Existing translation");
const script=sp.ensureSheet(languageDossier,"script");
const a=sp.add(script,"row"),ch=sp.add(script,"row");
sp.writeCell(a,0,"a");sp.writeCell(a,1,"ɑ");
sp.writeCell(ch,0,"ch");sp.writeCell(ch,1,"tʃ");
sp.add(a,"modifier",{context:"end",sound:"ə"});
assert.equal(sp.transliterate("cha",sp.kids(script,"row")),"tʃə");
assert.equal(sp.transliterate("ach",sp.kids(script,"row")),"ɑtʃ");
assert.equal(sp.transliterate("🙂a",sp.kids(script,"row")),"🙂ə");
const magicDossier=createCatalogDossier(fakeDoc.createElement("entity"),"magic","Example");
assert.strictEqual(sp.ensureSheet(magicDossier,"spell"),sp.panelNamed(magicDossier,"Книга заклинаний"));
const artifact=sp.ensureSheet(magicDossier,"artifact");
assert.strictEqual(sp.ensureSheet(magicDossier,"artifact"),artifact);
assert.equal(sp.kids(artifact,"column").length,4);
console.log("Specialist module model: existing rows, independent guidebook categories, pronunciation rules passed");
require.extensions[".tsx"]=(m,file)=>m._compile(ts.transpileModule(fs.readFileSync(file,"utf8"),{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,esModuleInterop:true,target:ts.ScriptTarget.ES2022}}).outputText,file);
const {SpecialistWorkspace}=require("./ui/specialist-workspace.tsx");
const keyCache=new WeakMap();let keyIndex=0;
const elementKey=e=>{if(!keyCache.has(e))keyCache.set(e,String(++keyIndex));return keyCache.get(e)};
for(const [kind,label] of [["languages","Лексикон и знаки"],["magic","Гримуар"],["encyclopedia","Оглавление"],["research","Источники и аннотации"]]){
 const dossier=createCatalogDossier(fakeDoc.createElement("entity"),kind,"Example");
 const output=renderToStaticMarkup(React.createElement(SpecialistWorkspace,{kind,dossier,recordId:"test",records:[],keyOf:elementKey,change:()=>{},pick:()=>{},remove:()=>{},notice:()=>{}}));
 assert.ok(output.includes(label),kind);
 assert.match(output,/special-workspace/);
}
console.log("All four specialized workspaces render their initial interface");

{
const {upsertPage,closePage,PageTabs}=require("./ui/page-tabs.tsx");
const pageEntry=(key,title)=>({key,title,subtitle:"Record",kind:"characters",record:key,version:"",section:0,readMode:true,special:false,target:"",tool:null});
const a=pageEntry("a","Alpha"),b=pageEntry("b","Beta"),c=pageEntry("c","Gamma");
let opened=upsertPage(upsertPage([],a),b);
assert.equal(opened.length,2);assert.strictEqual(upsertPage(opened,a),opened);
opened=upsertPage(opened,{...a,section:2});assert.equal(opened[0].section,2);
assert.equal(closePage(opened,"a","b").activate,undefined);
assert.equal(closePage(opened,"a","a").activate.key,"b");
assert.equal(closePage([a],"a","a").activate,null);
assert.equal(closePage([a,b,c],"b","b").activate.key,"c");
assert.match(renderToStaticMarkup(React.createElement(PageTabs,{tabs:opened,active:"a",onActivate:()=>{},onClose:()=>{}})),/aria-selected="true"/);
console.log("Page tabs: open, deduplicate, restore, close and render passed");

}

{
 const {matchingReferences,referenceFor,ReferenceValue,referenceHref,referenceId}=require("./ui/project-references.tsx");
 const entries=[{id:"city-1",name:"Aster",kind:"locations",label:"City",open:()=>{}},{id:"lang-1",name:"Aster",kind:"languages",label:"Language",open:()=>{}},{id:"person-1",name:"Mira",kind:"characters",label:"Person",open:()=>{}}];
 assert.deepEqual(matchingReferences("Место рождения",entries).map(x=>x.id),["city-1"]);
 assert.deepEqual(matchingReferences("Язык",entries).map(x=>x.id),["lang-1"]);
 assert.equal(matchingReferences("Цвет глаз",entries).length,0);
 assert.equal(referenceFor("Aster","",entries),undefined);
 assert.equal(referenceFor("Old name","city-1",entries).name,"Aster");
 assert.equal(referenceFor("Aster","deleted",entries),undefined);
 assert.equal(referenceId(referenceHref("city/1")),"city/1");
 assert.equal(referenceId("https://example.com"),"");
 const html=renderToStaticMarkup(React.createElement(ReferenceValue,{value:"Old name",id:"city-1",entries}));
 assert.match(html,/worldbook:\/\/record\/city-1/);assert.match(html,/Aster/);
 assert.doesNotMatch(renderToStaticMarkup(React.createElement(ReferenceValue,{value:"Aster",id:"deleted",entries})),/<a /);
 console.log("Contextual project references: field routing, stable identifiers, ambiguity and clickable rendering passed");
}

{
 const {defaultTheme,projectThemes,cardStyles,backgrounds,normalizeTheme,themeTokens,contrast,readProjectTheme,writeProjectTheme,backgroundArt,readModuleBackground,writeModuleBackground,moduleBackgroundFrom,moduleBackgroundTokens}=require("./ui/project-theme.ts");
 assert.equal(projectThemes.length,9);assert.equal(new Set(projectThemes.map(t=>t.cardStyle)).size,9);assert.equal(new Set(projectThemes.map(t=>t.font)).size,9);assert.equal(normalizeTheme({palette:"ember",cardStyle:"framed",font:"system"}).cardStyle,"bastion");assert.equal(cardStyles.length,12);assert.equal(backgrounds.length,16);
 const root=fakeDoc.createElement("worldbook");assert.deepEqual(readProjectTheme(root),defaultTheme);writeProjectTheme(root,projectThemes[2]);assert.deepEqual(readProjectTheme(root),projectThemes[2]);writeProjectTheme(root,projectThemes[4]);assert.equal(root.children.length,1);assert.deepEqual(readProjectTheme(root),projectThemes[4]);
 for(const t of projectThemes){for(const light of [false,true]){const css=themeTokens(t,light);assert.ok(contrast(css["--text"],css["--surface"])>=4.5,t.name);assert.ok(contrast(css["--accent"],css["--surface"])>=4.5,t.name);assert.ok(css["--project-radius"].endsWith("px"))}if(t.background.startsWith("art-"))assert.match(backgroundArt(t.background),/^url\("\.\/theme-art\/[a-z]+\.webp"\)$/);else if(t.background!=="neutral")assert.match(backgroundArt(t.background),/^url\("data:image\/svg\+xml,/)}
 const invalid=normalizeTheme({accent:"url(evil)",surface:"white",image:"https://example.com",opacity:0,radius:100,cardStyle:"bad",font:"bad",fit:"bad"});assert.equal(invalid.accent,defaultTheme.accent);assert.equal(invalid.image,"");assert.equal(invalid.opacity,84);assert.equal(invalid.radius,28);assert.equal(invalid.cardStyle,"neutral");
 const modRoot=fakeDoc.createElement("worldbook");const forest=moduleBackgroundFrom(projectThemes[1]),polar=moduleBackgroundFrom(projectThemes[8]);assert.equal(readModuleBackground(modRoot,"characters"),null);writeModuleBackground(modRoot,"characters",forest);writeModuleBackground(modRoot,"timeline",polar);assert.deepEqual(readModuleBackground(modRoot,"characters"),forest);assert.deepEqual(readModuleBackground(modRoot,"timeline"),polar);assert.match(moduleBackgroundTokens(defaultTheme,forest)["--project-background"],/forest.webp/);assert.equal(Object.keys(moduleBackgroundTokens(defaultTheme,forest)).length,5);writeModuleBackground(modRoot,"characters",null);assert.equal(readModuleBackground(modRoot,"characters"),null);assert.deepEqual(readModuleBackground(modRoot,"timeline"),polar);
 const custom=normalizeTheme({...projectThemes[2],image:"data:image/png;base64,AAAA",cardImage:"data:image/webp;base64,AAAA",background:"custom",fit:"tile"});const css=themeTokens(custom);assert.match(css["--project-background"],/data:image\/png/);assert.match(css["--project-card-decoration"],/data:image\/webp/);assert.equal(css["--project-repeat"],"repeat");
 const {ThemePreview}=require("./ui/theme-editor.tsx");const output=renderToStaticMarkup(React.createElement(ThemePreview,{theme:projectThemes[2]}));assert.match(output,/data-project-appearance="glass"/);assert.match(output,/Хранитель хроник/);
 console.log("Project themes: presets, independent options, contrast, persistence, validation and previews passed");
}

{const {defaultPanelDesign,normalizePanelDesign,readPanelDesign,writePanelDesign,panelPresentation}=require("./ui/panel-design.tsx");const p={attrs:{},getAttribute(k){return this.attrs[k]||null},setAttribute(k,v){this.attrs[k]=v},removeAttribute(k){delete this.attrs[k]}};assert.deepEqual(readPanelDesign(p),defaultPanelDesign);const d=normalizePanelDesign({shape:"crest",ornament:"seal",accent:"#aabbcc",surface:"#ffffff",background:"art-forest",opacity:92,border:3,font:"forest",hideTitle:true});writePanelDesign(p,d);assert.deepEqual(readPanelDesign(p),d);assert.equal(panelPresentation(d,"neutral",true).ornament,"seal");assert.match(panelPresentation(d,"neutral",true).style["--panel-art"],/forest.webp/);assert.equal(panelPresentation(defaultPanelDesign,"framed",false).ornament,"crest");writePanelDesign(p,null);assert.deepEqual(readPanelDesign(p),defaultPanelDesign);assert.equal(normalizePanelDesign({shape:"bad",accent:"url(evil)"}).accent,"");console.log("Panel design: independent styles, theme inheritance, validation and reset passed")};

{const {defaultPanelDesign,normalizePanelDesign,panelPresentation,panelSignaturePresets}=require("./ui/panel-design.tsx");
 for(const p of panelSignaturePresets){const design=normalizePanelDesign({...defaultPanelDesign,shape:p.shape,font:p.font});assert.equal(design.shape,p.shape);assert.equal(design.font,p.font);assert.notEqual(panelPresentation(design,"neutral",true).ornament,"none");assert.equal(panelPresentation(defaultPanelDesign,p.shape,false).shape,p.shape);assert.equal(panelPresentation(defaultPanelDesign,p.shape,true).shape,p.shape);assert.equal(panelPresentation({...defaultPanelDesign,shape:"plain"},p.shape,true).shape,"plain");assert.ok(panelPresentation(design,"neutral",true).style["--panel-font"])}
 console.log("Signature card presets: shape, font and ornament normalization passed");
}
