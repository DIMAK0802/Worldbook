/** Native WebView2 needs pinch enabled to deliver touchpad gestures. Prevent
 *  its default page zoom while allowing graph handlers to process the event. */
export function installPageZoomGuard(target:Document){
 const wheel=(e:WheelEvent)=>{if(e.ctrlKey||e.metaKey)e.preventDefault()};
 const key=(e:KeyboardEvent)=>{if((e.ctrlKey||e.metaKey)&&["+","=","-","0","Add","Subtract"].includes(e.key))e.preventDefault()};
 target.addEventListener("wheel",wheel,{capture:true,passive:false});
 target.addEventListener("keydown",key,true);
 return ()=>{target.removeEventListener("wheel",wheel,true);target.removeEventListener("keydown",key,true)};
}
