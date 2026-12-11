import React,{useState} from 'react';
import {fn} from 'storybook/test';
import preview from '../.storybook/preview';
import {PanelDesignEditor,PanelDesignPreview,defaultPanelDesign,panelSignaturePresets} from '../ui/panel-design';

const meta=preview.meta({title:'Worldbook/PanelDesign',component:PanelDesignEditor,tags:['autodocs'],args:{initial:defaultPanelDesign,theme:'neutral',title:'Основные сведения',close:fn(),apply:fn()},parameters:{layout:'fullscreen',docs:{story:{inline:false,iframeHeight:660}}}});
export const Collection=meta.story({name:'Варианты оформления',render:(_,context)=>{
 const light=context.globals.worldbookTheme==='light';
 return <div className="wb-story-stack" style={{width:'min(100%,1150px)',margin:'0 auto',padding:'36px 24px'}}><div style={{color:'var(--muted)',letterSpacing:'.14em',fontSize:11}}>WORLDBOOK / КОЛЛЕКЦИЯ ФОРМ</div><h1 style={{fontFamily:'"Cormorant Garamond",Georgia,serif',fontSize:36}}>Карточки с характером</h1><p>Архитектура, ритм и типографика — при сохранении единой дизайн-системы.</p><div className="panel-signature-gallery" style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(240px,1fr))',gap:20,marginTop:16}}>{panelSignaturePresets.map((preset,i)=><section key={preset.shape}><div style={{color:'var(--muted)',fontSize:12,letterSpacing:'.1em'}}>0{i+1} / {preset.label}</div><PanelDesignPreview design={{...defaultPanelDesign,shape:preset.shape,font:preset.font}} theme="neutral" title={['Реестр земель','Хроника рода','Небесная механика'][i]} light={light}/></section>)}</div></div>
}});
function EditorDemo(args:React.ComponentProps<typeof PanelDesignEditor>){
 const [design,setDesign]=useState(args.initial),[open,setOpen]=useState(true);
 return <div className="wb-story-stack" style={{padding:20}}><PanelDesignPreview design={design} theme={args.theme} title={args.title} light={args.light}/><button type="button" onClick={()=>setOpen(true)}>Настроить карточку</button>{open&&<PanelDesignEditor {...args} initial={design} close={()=>setOpen(false)} apply={value=>{setDesign(value||defaultPanelDesign);setOpen(false)}}/>}</div>
}
export const Editor=meta.story({name:'Настройка карточки',render:(args,context)=><EditorDemo {...args} light={context.globals.worldbookTheme==='light'}/>});
