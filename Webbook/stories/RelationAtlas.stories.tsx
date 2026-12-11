import React,{useState} from 'react';
import {fn} from 'storybook/test';
import preview from '../.storybook/preview';
import {FlowCanvas} from '../ui/flow-canvas';
import type {PersonCard,RelationCard} from '../ui/flow-model';

const people:PersonCard[]=[
 {id:'a',name:'Ариадна Воронова',role:'Хранительница хроник',image:'',x:240,y:160},
 {id:'b',name:'Элиас Мор',role:'Картограф',image:'',x:550,y:100},
 {id:'c',name:'Лианна Соль',role:'Правительница',image:'',x:550,y:310},
 {id:'d',name:'Северин Таль',role:'Посланник',image:'',x:240,y:420},
];
const relations:RelationCard[]=[
 {id:'1',from:'a',to:'b',label:'Доверие',typeLabel:'Союзники',color:'#d4a475',line:'solid',direction:'both',selected:false},
 {id:'2',from:'a',to:'c',label:'Долг',typeLabel:'Соперники',color:'#c77e99',line:'dashed',direction:'one',selected:false},
 {id:'3',from:'c',to:'d',label:'Присяга',color:'#82b5ab',line:'solid',direction:'one',selected:false},
];
function AtlasExample(args:React.ComponentProps<typeof FlowCanvas>){
 const [cards,setCards]=useState(args.people),[edges,setEdges]=useState(args.relations),[status,setStatus]=useState('Выберите карточку');
 return <div className="wb-story-stack" style={{width:'min(100%,1100px)',height:'min(90vh,760px)',margin:'0 auto',padding:20,display:'flex',flexDirection:'column'}}><output aria-label="Действие">{status}</output><div className="graph-canvas flow-canvas" style={{flex:1,minHeight:320}}><FlowCanvas {...args} people={cards} relations={edges} onSave={(id,x,y)=>setCards(old=>old.map(p=>p.id===id?{...p,x,y}:p))} onOpen={id=>setStatus('Досье: '+id)} onCardAction={id=>setStatus('Связь от: '+id)} onPickTarget={id=>setStatus('Карточка: '+id)} onSelect={id=>setEdges(old=>old.map(r=>({...r,selected:r.id===id})))} onConnect={(from,to)=>setStatus(from+' → '+to)}/></div></div>
}
const meta=preview.meta({title:'Worldbook/RelationAtlas',component:FlowCanvas,tags:['autodocs'],args:{people,relations,family:false,showLabels:true,minimapHost:null,onSave:fn(),onOpen:fn(),onSelect:fn(),onConnect:fn(),onReady:fn(),onZoom:fn(),onPickTarget:fn(),onCardAction:fn()},parameters:{layout:'fullscreen',docs:{story:{inline:false,iframeHeight:560}}},render:args=><AtlasExample {...args}/>});
export const Atlas=meta.story({name:'Атлас отношений'});
