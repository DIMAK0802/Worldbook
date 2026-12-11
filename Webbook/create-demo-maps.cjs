// Synthetic, original cartography for the Seven Beacons demo. No external assets.
const {createCanvas}=require('@napi-rs/canvas');
const fs=require('node:fs');
const W=1600,H=1000;
function rng(seed){return ()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}}
function island(cx,cy,rx,ry,seed){const r=rng(seed);return Array.from({length:34},(_,i)=>{const a=i/34*Math.PI*2,k=.79+r()*.23;return [cx+Math.cos(a)*rx*k,cy+Math.sin(a)*ry*k]})}
function path(c,points){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x*W,y*H):c.moveTo(x*W,y*H));c.closePath()}
function makeArt({title,subtitle,islands,details=false}){
 const cv=createCanvas(W,H),c=cv.getContext('2d'),r=rng(details?7725:2807);
 const water=c.createLinearGradient(0,0,W,H);water.addColorStop(0,'#132e37');water.addColorStop(.52,'#244a50');water.addColorStop(1,'#112d39');c.fillStyle=water;c.fillRect(0,0,W,H);
 // Fine hydrographic lines, lightly irregular, lower contrast than the coast.
 c.lineWidth=1;c.strokeStyle='rgba(180,211,202,.11)';
 for(let y=30;y<H;y+=35){c.beginPath();for(let x=0;x<=W;x+=12){const yy=y+3*Math.sin(x/105+y/48)+1.5*Math.sin(x/23-y/40);x?c.lineTo(x,yy):c.moveTo(x,yy)}c.stroke()}
 for(let i=0;i<1600;i++){c.fillStyle='rgba(208,224,216,.035)';c.fillRect(r()*W,r()*H,1,1)}
 for(const item of islands){
  const pts=island(item.x,item.y,item.rx,item.ry,item.seed);
  path(c,pts);c.strokeStyle='rgba(181,208,197,.15)';c.lineWidth=18;c.lineJoin='round';c.stroke();c.strokeStyle='#aab49e';c.lineWidth=5;c.stroke();
  const land=c.createRadialGradient(item.x*W,item.y*H,10,item.x*W,item.y*H,item.rx*W);land.addColorStop(0,'#7c8c6d');land.addColorStop(.64,'#a1a17f');land.addColorStop(1,'#b5aa87');c.fillStyle=land;c.fill();c.strokeStyle='#dfd4aa';c.lineWidth=2;c.stroke();
  c.save();path(c,pts);c.clip();
  // Texture and ridge lines, clipped to the land.
  for(let i=0;i<1500;i++){const x=(item.x+(r()-.5)*2*item.rx)*W,y=(item.y+(r()-.5)*2*item.ry)*H;c.fillStyle=i%3?'rgba(239,229,189,.075)':'rgba(46,66,54,.085)';c.fillRect(x,y,1.5+r()*2,1+r()*2)}
  for(let i=0;i<4;i++){const v=.28+i*.14;c.beginPath();for(let j=0;j<pts.length;j++){const x=(item.x+(pts[j][0]-item.x)*v)*W,y=(item.y+(pts[j][1]-item.y)*v)*H;j?c.lineTo(x,y):c.moveTo(x,y)}c.closePath();c.strokeStyle='rgba(64,83,63,.19)';c.lineWidth=1;c.stroke()}
  for(let i=0;i<Math.max(6,Math.round(item.rx*100));i++){const x=(item.x+(r()-.5)*item.rx*1.4)*W,y=(item.y+(r()-.5)*item.ry*1.3)*H,sz=8+r()*16;c.lineWidth=1.3;c.beginPath();c.moveTo(x-sz,y+sz*.65);c.lineTo(x,y-sz);c.lineTo(x+sz,y+sz*.65);c.closePath();c.fillStyle='#536a5b';c.fill();c.strokeStyle='#c7c5a0';c.stroke();c.beginPath();c.moveTo(x-sz*.35,y-sz*.4);c.lineTo(x,y-sz);c.lineTo(x+sz*.37,y-sz*.35);c.strokeStyle='#ddd9b7';c.stroke()}
  for(let i=0;i<Math.round(item.rx*120);i++){const x=(item.x+(r()-.5)*item.rx*1.7)*W,y=(item.y+(r()-.5)*item.ry*1.7)*H;c.beginPath();c.arc(x,y,2+r()*4,0,Math.PI*2);c.fillStyle='rgba(42,81,63,.63)';c.fill()}
  c.restore();
 }
 // Cartographic frame and title placed away from demo pins.
 c.strokeStyle='rgba(221,208,166,.60)';c.lineWidth=2;c.strokeRect(18,18,W-36,H-36);c.strokeStyle='rgba(221,208,166,.24)';c.strokeRect(24,24,W-48,H-48);
 c.fillStyle='rgba(15,39,47,.88)';c.fillRect(38,38,details?610:660,99);
 c.strokeStyle='#d0bd8b';c.lineWidth=1.5;c.strokeRect(38,38,details?610:660,99);
 c.fillStyle='#e4d5af';c.font='600 32px Georgia';c.fillText(title,58,81);
 c.font='16px "Segoe UI"';c.fillStyle='#b9cfca';c.fillText(subtitle,59,111);
 c.textAlign='center';c.font='italic 19px Georgia';c.fillStyle='rgba(230,225,191,.68)';
 for(const item of islands){if(item.label)c.fillText(item.label,item.x*W,(item.y-item.ry*.64)*H)}
 c.textAlign='left';c.font='13px "Segoe UI"';c.fillStyle='rgba(218,213,182,.65)';c.fillText('КАРТОГРАФИЧЕСКИЙ АРХИВ • СЕМЬ МАЯКОВ',40,H-40);
 return 'data:image/png;base64,'+cv.toBuffer('image/png').toString('base64');
}
const overviewImage=makeArt({title:'Архипелаг Семи Маяков',subtitle:'Обзорная карта · архив навигации Эймара',islands:[
{x:.245,y:.25,rx:.125,ry:.14,seed:1,label:'Северный остров'},
{x:.435,y:.51,rx:.145,ry:.155,seed:23,label:'Центральный остров'},
{x:.105,y:.53,rx:.068,ry:.125,seed:3,label:'Западный'},
{x:.25,y:.79,rx:.11,ry:.105,seed:4,label:'Южный остров'},
{x:.60,y:.25,rx:.11,ry:.105,seed:5,label:'Верхний остров'},
{x:.705,y:.78,rx:.115,ry:.12,seed:6,label:'Нижний остров'},
{x:.864,y:.45,rx:.083,ry:.125,seed:7,label:'Восточный остров'}]});
const straitImage=makeArt({title:'Штормовой пролив',subtitle:'Дальний восточный сектор · подход к седьмому узлу',details:true,islands:[
{x:.24,y:.54,rx:.24,ry:.36,seed:42,label:'Западный берег'},
{x:.75,y:.42,rx:.18,ry:.29,seed:71,label:'Остров Седьмого маяка'},
{x:.61,y:.84,rx:.14,ry:.095,seed:86,label:'Скалистая гряда'}]});
const layer=(id,name,visible=true)=>({id,name,visible,locked:false});
const ref=(kind,id)=>({kind,id});
const f=(id,kind,layerId,name,points,color,extra={})=>({id,kind,layerId,name,points:points.map(([x,y])=>({x,y})),note:'',icon:'place',iconImage:'',size:32,showLabel:true,legendLabel:'',color,opacity:.25,reference:null,...extra});
const amber='#e4bc79',aqua='#68c7a0',pink='#d98aa4',blue='#7dc4e9',purple='#b69cff';
const beacon=(id,name,x,y,reference=null,note='')=>f(id,'pin','geo',name,[[x,y]],amber,{icon:'star',legendLabel:'Маяки',reference,note,size:30});
const root={width:W,height:H,scale:24,unit:'км',grid:false,gridSpacing:100,compass:true,legend:true};
const maps=[
 {...root,id:'demo-map-archipelago',name:'Архипелаг Семи Маяков',description:'Обзорная карта мира: семь узлов резонансной сети, Эймар, морской маршрут экспедиции Лиры и опасный восточный пролив. Метки открывают связанные записи проекта; через точку «Штормовой пролив» можно перейти к подробной карте.',image:overviewImage,layers:[layer('geo','География и маяки'),layer('exp','Экспедиция Лиры'),layer('danger','Течения и опасности')],features:[
  beacon('b1','Северный маяк',.245,.235,ref('event','e1'),'Здесь началась катастрофа 2018 года.'),
  beacon('b2','Маяк II',.41,.47),beacon('b3','Маяк III',.105,.53),beacon('b4','Маяк IV',.25,.79),beacon('b5','Маяк V',.60,.25),beacon('b6','Маяк VI',.705,.78),beacon('b7','Седьмой маяк',.865,.39,ref('record','demo-beacon7'),'Последний узел резонансной сети.'),
  f('eymar','pin','geo','Порт Эймар',[[.49,.57]],blue,{icon:'port',legendLabel:'Гавани',reference:ref('record','demo-eymar'),note:'Главный порт и отправная точка экспедиции.',size:38}),
  f('detail','pin','geo','Штормовой пролив',[[.73,.29]],aqua,{icon:'flag',legendLabel:'Карты',reference:ref('map','demo-map-strait'),note:'Открыть карту подхода к седьмому узлу.'}),
  f('expedition','route','exp','Путь команды Лиры',[[.49,.57],[.58,.62],[.68,.57],[.78,.49],[.865,.39]],amber,{legendLabel:'Маршруты',reference:ref('event','e6'),note:'Маршрут через эфирный туман после сбора команды в Эймаре.'}),
  f('meeting','note','exp','Сбор команды',[[.43,.69]],pink,{legendLabel:'События',reference:ref('event','e4'),note:'Лира, Мира, Каэль, Ная и Тарен собираются перед отплытием.'}),
  f('fog','polygon','danger','Эфирный туман',[[.66,.35],[.78,.30],[.91,.33],[.94,.51],[.77,.63],[.67,.55]],purple,{legendLabel:'Опасные воды',opacity:.17,reference:ref('record','demo-magic'),note:'Нестабильные эфирные течения и недостаточная видимость.'}),
  f('watch','ellipse','danger','Зона наблюдения',[[.19,.16],[.32,.32]],pink,{legendLabel:'Наблюдения',opacity:.13,reference:ref('record','demo-lore')}),
  f('signal','note','danger','Аномальный сигнал',[[.53,.36]],pink,{legendLabel:'События',reference:ref('event','e3'),note:'Ная обнаружила повторяющийся резонанс.'})
 ]},
 {...root,id:'demo-map-strait',name:'Штормовой пролив — Седьмой маяк',description:'Детальная карта дальнего восточного пролива: безопасный проход, район повреждённого резонатора и места высадки. Масштаб отличается от обзорной карты.',image:straitImage,scale:3,grid:false,layers:[layer('geo','Берега и маяк'),layer('exp','Путь экспедиции'),layer('danger','Опасные зоны')],features:[
  f('return','pin','geo','К обзорной карте',[[.12,.35]],aqua,{icon:'flag',legendLabel:'Карты',reference:ref('map','demo-map-archipelago'),note:'Вернуться к атласу архипелага.'}),
  beacon('beacon-detail','Седьмой маяк',.755,.35,ref('record','demo-beacon7'),'Станция с вахтой из 12 смотрителей.'),
  f('station','rectangle','geo','Резонатор',[[.72,.39],[.81,.49]],amber,{legendLabel:'Технологии',reference:ref('record','demo-tech'),opacity:.19,note:'Повреждённый узел сети.'}),
  f('landing','pin','exp','Высадка команды',[[.59,.57]],blue,{icon:'port',legendLabel:'Гавани',reference:ref('event','e7'),note:'Мира и Ная обнаруживают повреждение резонатора.'}),
  f('safe-route','route','exp','Безопасный проход',[[.31,.58],[.42,.66],[.53,.64],[.59,.57],[.69,.51],[.75,.43]],amber,{legendLabel:'Маршруты',reference:ref('event','e9'),note:'Открыт после восстановления резонанса.'}),
  f('fog-detail','polygon','danger','Зона эфирных течений',[[.37,.24],[.58,.19],[.65,.35],[.57,.56],[.44,.53]],purple,{legendLabel:'Опасные воды',opacity:.17,reference:ref('event','e6')}),
  f('crystals','ellipse','danger','Кристаллическое поле',[[.72,.51],[.84,.60]],aqua,{legendLabel:'Наблюдения',reference:ref('record','demo-magic'),opacity:.22}),
  f('note-naya','note','exp','Наблюдения Наи',[[.64,.20]],pink,{legendLabel:'События',reference:ref('record','naya'),note:'Запись: частота сигнала меняется возле кристаллической гряды.'})
 ]}
];
if(!process.argv[2])throw Error('Usage: node create-demo-maps.cjs output.json');
fs.writeFileSync(process.argv[2],JSON.stringify(maps),'utf8');
console.log('Created '+maps.length+' maps, '+maps.reduce((n,m)=>n+m.features.length,0)+' elements.');
