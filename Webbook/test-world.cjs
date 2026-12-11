const fs=require('fs'),ts=require('typescript'),assert=require('node:assert/strict');
const src=fs.readFileSync('ui/world-model.ts','utf8');
const mod={exports:{}};
new Function('exports','module',ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(mod.exports,mod);
const m=mod.exports,g=m.gregorian;
assert.deepEqual(m.emptyWorld().manuscripts,[]);
assert.deepEqual(m.readWorld({children:[{tagName:'worldModules',textContent:'{"maps":[]}'}]}).manuscripts,[]);
const manuscript={id:'book',name:'Тест',chapters:[{id:'chapter',name:'Глава 1',text:'Текст\n\n**Жирный**'}]};
assert.deepEqual(m.readWorld({children:[{tagName:'worldModules',textContent:JSON.stringify({manuscripts:[manuscript]})}]}).manuscripts,[manuscript]);
for(const d of ['0001-01-01','1900-02-28','2000-02-29','2026-12-08','-10-03-01','0-02-29']){const n=m.dateToDay(g,d);assert.notEqual(n,null);assert.deepEqual(m.dayToDate(g,n),m.parseDate(d))}
assert.equal(m.dateToDay(g,'1900-02-29'),null);
const c={...g,id:'custom',months:[{name:'A',days:10},{name:'B',days:20}],leapEvery:3,leapMonth:2,epoch:100};
assert.equal(m.dateToDay(c,'1-01-01'),100);
assert.equal(m.daysInMonth(c,3,2),21);
for(let n=-100;n<300;n++)assert.equal(m.dateToDay(c,m.formatDate(m.dayToDate(c,n))),n);
assert.equal(m.partialDay(g,'1992'),m.dateToDay(g,'1992-01-01'));
assert.equal(m.partialDay(g,'1992-02',true),m.dateToDay(g,'1992-02-29'));
assert.equal(m.partialDay(g,'~1992-02-01'),m.dateToDay(g,'1992-02-01'));
assert.equal(m.ageAtDay('1992-12-08',m.dateToDay(g,'2026-12-07')),'33');
const a={id:'a',name:'A',calendar:'gregorian',start:'1992',end:'',people:[],causes:[]},b={...a,id:'b',start:'1993',causes:['a']};
const arc={points:[{event:'a',notes:'',values:{power:'2'}}]};
assert.deepEqual(m.eventOrder([b,a],[]).map(e=>e.id),['a','b']);
assert.deepEqual(m.stateAt(arc,'b',[b,a],[],{power:'1',name:'X'}),{power:'2',name:'X'});
const data=m.deleteEvent({...m.emptyWorld(),events:[a,b],arcs:[arc]},'a');
assert.deepEqual(data.events[0].causes,[]);assert.deepEqual(data.arcs[0].points,[]);
console.log('World modules: calendar roundtrips, partial dates, age, arcs and cascade tests passed');
const timelineMod={exports:{}};
new Function('exports','module','require',ts.transpileModule(fs.readFileSync('ui/timeline-model.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(timelineMod.exports,timelineMod,()=>m);
const t=timelineMod.exports;
const events=[{...a,track:'A',start:'2026-01-01'},{...b,track:'A',start:'2026-01-02'},{...a,id:'c',track:'B',timelinePage:'other'},{...b,id:'d',track:'B',start:'2026-01-02'}];
assert.equal(t.timelinePages({...m.emptyWorld(),events}).length,2);
assert.equal(t.eventPage(events[0]),'main');
let moved=t.moveTimelineCard(events,[],'main','a','A','b');
assert.deepEqual(t.boardEvents(moved.filter(e=>e.track==='A'),[]).map(e=>e.id),['b','a']);
moved=t.moveTimelineCard(moved,[],'main','a','B','d');
assert.equal(moved.find(e=>e.id==='a').track,'B');
assert.strictEqual(moved.find(e=>e.id==='c'),events[2]);
assert.strictEqual(t.moveTimelineCard(events,[],'main','c','A'),events);
const packed=t.packTimeline(events.filter(e=>e.track==='A'),[],m.dateToDay(g,'2026-01-01'),365,840);
assert.equal(packed.length,2);assert.notEqual(packed[0].row,packed[1].row);
assert.equal(packed[0].left,0);assert.ok(packed[1].left>0);
console.log('Timeline: legacy migration, independent pages, reordering, cross-lane moves and collision-free date packing passed');

{
const mapMod={exports:{}};
new Function('exports','module',ts.transpileModule(fs.readFileSync('ui/map-model.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(mapMod.exports,mapMod);
const mapModel=mapMod.exports, atlas=mapModel.createWorldMap('atlas');
assert.equal(atlas.features.length,0);assert.equal(atlas.layers.length,1);
const p={x:.2,y:.3};const round=mapModel.normalizedCoordinates(...mapModel.worldCoordinates(p,1200,800),1200,800);assert.ok(Math.abs(round.x-p.x)<1e-9&&Math.abs(round.y-p.y)<1e-9);
assert.equal(mapModel.pathDistance([{x:0,y:0},{x:.5,y:0},{x:.5,y:.5}],{width:1200,height:800,scale:100}),1000);
assert.equal(mapModel.pathDistance([{x:0,y:0},{x:.5,y:0}],{width:1200,height:800,scale:10}),60);
assert.equal(mapModel.ellipsePoints({x:.2,y:.3},{x:.8,y:.9}).length,48);
const moved=mapModel.moveFeature([{x:.2,y:.3},{x:.6,y:.7}],{x:1,y:0});assert.ok(moved.every(p=>p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1));assert.ok(Math.abs(moved[1].x-moved[0].x-.4)<1e-9);
const pin=mapModel.featureFromPoints('pin','pin','base',[p]);const layer={id:'second',name:'Other',visible:true,locked:false};const withLayer={...atlas,layers:[...atlas.layers,layer],features:[{...pin,layerId:'second'}]};
assert.equal(mapModel.removeMapLayer(withLayer,'second').features[0].layerId,'base');assert.equal(mapModel.removeMapLayer(atlas,'base').layers.length,1);
const invalid=mapModel.normalizeMap({...atlas,features:[{...pin,points:[{x:2,y:-1}],layerId:'notfound',color:'url(evil)',reference:{kind:'record',id:'r'}},{...pin,id:'bad',kind:'polygon',points:[p]}],image:'https://outside.invalid/image.png'});
assert.equal(invalid.features.length,1);assert.deepEqual(invalid.features[0].points[0],{x:1,y:0});assert.equal(invalid.features[0].layerId,'base');assert.equal(invalid.image,'');assert.equal(invalid.features[0].reference.id,'r');assert.equal(m.emptyWorld().maps.length,0);
console.log('Atlas model: coordinates, scale, geometry, layer reassign and validation passed');

}

{const mapMod2={exports:{}};new Function('exports','module',ts.transpileModule(fs.readFileSync('ui/map-model.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(mapMod2.exports,mapMod2);const m=mapMod2.exports,world={width:1200,height:800,scale:20};
assert.ok(Math.abs(m.calibrationScale([{x:.2,y:.2},{x:.7,y:.2}],world,120)-20)<1e-9);
assert.equal(m.calibrationScale([{x:0,y:0},{x:0,y:0}],world,10),null);
assert.ok(Math.abs(m.featureArea({kind:'rectangle',points:[{x:0,y:0},{x:.5,y:.5}]},world)-9600)<1e-6);
assert.equal(m.editVertex([{x:.1,y:.1},{x:.5,y:.6}],1,{x:.1,y:.6},'rectangle')[1].x,.5);
assert.ok(m.mapIcons.length>=50);
console.log('Atlas precision: calibration, area, vertex validation and icon library passed');}
