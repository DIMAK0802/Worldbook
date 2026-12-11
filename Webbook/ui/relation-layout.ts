export type Point={x:number,y:number};
export type Link={from:string,to:string};
const W=200,H=84;
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
const orient=(a:Point,b:Point,c:Point)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
export function crosses(a:Point,b:Point,c:Point,d:Point){return orient(a,b,c)*orient(a,b,d)<-1e-6&&orient(c,d,a)*orient(c,d,b)<-1e-6}
export function inCard(p:Point,c:Point,pad=18){return Math.abs(p.x-c.x)<W/2+pad&&Math.abs(p.y-c.y)<H/2+pad}
const overlap=(a:Point,b:Point)=>Math.abs(a.x-b.x)<W+60&&Math.abs(a.y-b.y)<H+60;
function segmentHits(a:Point,b:Point,c:Point){for(let i=1;i<12;i++){const t=i/12;if(inCard({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t},c))return true}return false}
export function layoutScore(positions:Map<string,Point>,edges:Link[]){
 let score=0;const e=edges.filter(e=>positions.has(e.from)&&positions.has(e.to)&&e.from!==e.to);
 for(let i=0;i<e.length;i++){
  const a=positions.get(e[i].from)!,b=positions.get(e[i].to)!;score+=distance(a,b)*.003;
  for(const [id,c] of positions)if(id!==e[i].from&&id!==e[i].to&&segmentHits(a,b,c))score+=12;
  for(let j=i+1;j<e.length;j++){const f=e[j];if([e[i].from,e[i].to].includes(f.from)||[e[i].from,e[i].to].includes(f.to))continue;
   if(crosses(a,b,positions.get(f.from)!,positions.get(f.to)!))score+=20}
 }return score;
}
// Connected components, degree-centered rings and deterministic crossing minimization.
// Bounded optimization avoids expensive iterative physics on large projects.
export function layoutRelations(ids:string[],links:Link[],fixed=new Map<string,Point>()):Map<string,Point>{
 const unique=[...new Set(ids)],adj=new Map(unique.map(id=>[id,new Set<string>()]));
 for(const e of links)if(e.from!==e.to&&adj.has(e.from)&&adj.has(e.to)){adj.get(e.from)!.add(e.to);adj.get(e.to)!.add(e.from)}
 const seen=new Set<string>(),groups:string[][]=[];
 for(const id of unique){if(seen.has(id))continue;const group=[id];seen.add(id);for(let i=0;i<group.length;i++)for(const n of adj.get(group[i])!)if(!seen.has(n)){seen.add(n);group.push(n)}groups.push(group)}
 groups.sort((a,b)=>b.length-a.length);
 const result=new Map<string,Point>();let left=0,top=0,rowHeight=0;const rowLimit=Math.max(1300,Math.sqrt(unique.length)*380);
 for(const group of groups){
  const ranked=[...group].sort((a,b)=>adj.get(b)!.size-adj.get(a)!.size||a.localeCompare(b));
  const hub=ranked.length>=4&&adj.get(ranked[0])!.size>=3?ranked.shift():undefined;
  // A minimum 300px slot spacing leaves room for edge labels and cards.
  const slots:Point[]=[];const count=ranked.length;
  if(count===1)slots.push({x:0,y:0});else if(count===2)slots.push({x:-180,y:0},{x:180,y:0});else{
   const radius=Math.max(330,300/(2*Math.sin(Math.PI/count)));
   for(let i=0;i<count;i++){const angle=-Math.PI/2+2*Math.PI*i/count;slots.push({x:Math.round(radius*Math.cos(angle)),y:Math.round(radius*Math.sin(angle)*.78)})}
  }
  const local=new Map<string,Point>(ranked.map((id,i)=>[id,slots[i]]));if(hub)local.set(hub,{x:0,y:0});
  const set=new Set(group),edges=links.filter(e=>set.has(e.from)&&set.has(e.to));
  if(group.length<=26&&edges.length<=95){let best=layoutScore(local,edges);for(let pass=0;pass<3;pass++){let improved=false;for(let i=0;i<ranked.length;i++)for(let j=i+1;j<ranked.length;j++){const a=ranked[i],b=ranked[j],p=local.get(a)!,q=local.get(b)!;local.set(a,q);local.set(b,p);const s=layoutScore(local,edges);if(s+1e-6<best){best=s;improved=true}else{local.set(a,p);local.set(b,q)}}if(!improved)break}}
  const values=[...local.values()],minX=Math.min(...values.map(p=>p.x)),maxX=Math.max(...values.map(p=>p.x)),minY=Math.min(...values.map(p=>p.y)),maxY=Math.max(...values.map(p=>p.y));
  const width=maxX-minX+360,height=maxY-minY+250;if(left&&left+width>rowLimit){left=0;top+=rowHeight;rowHeight=0}
  for(const [id,p] of local)result.set(id,{x:p.x-minX+left+180,y:p.y-minY+top+125});
  left+=width;rowHeight=Math.max(rowHeight,height);
 }
 // Existing manual positions are never changed; place newly added cards in a free slot.
 for(const [id,p] of fixed)if(result.has(id))result.set(id,p);
 const occupied=[...fixed].filter(([id])=>result.has(id)).map(([,p])=>p);
 for(const id of unique){if(fixed.has(id))continue;const p=result.get(id)!;let next=p;if(occupied.some(q=>overlap(q,next))){for(let ring=1;ring<=unique.length+1;ring++){const candidates=Array.from({length:8*ring},(_,i)=>{const a=i*Math.PI/(4*ring);return {x:Math.max(125,Math.round(p.x+ring*310*Math.cos(a))),y:Math.max(80,Math.round(p.y+ring*180*Math.sin(a)))}});const free=candidates.find(c=>!occupied.some(q=>overlap(q,c)));if(free){next=free;break}}}result.set(id,next);occupied.push(next)}
 return result;
}
