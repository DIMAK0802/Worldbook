import React from "react";
import {BookOpen,UserRound,Folder,Search,Plus,Ellipsis,ChevronLeft,X,Image,Check,Menu,Palette} from "lucide-react";
const icons={book:BookOpen,person:UserRound,folder:Folder,search:Search,plus:Plus,settings:Ellipsis,back:ChevronLeft,close:X,image:Image,check:Check,menu:Menu,palette:Palette};
export function Icon({name}:{name:string}){const Symbol=icons[name as keyof typeof icons];return <span className="ico" aria-hidden>{Symbol?<Symbol size="1em" strokeWidth={1.8}/>:name}</span>}
