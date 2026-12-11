import React from "react";
export const linePatterns=[
 {value:"solid",label:"Сплошная"},{value:"dash",label:"Штриховая"},{value:"dot",label:"Пунктирная"},{value:"double",label:"Двойная"},
 {value:"dash-dot",label:"Штрих-точка"},{value:"long-dash",label:"Длинные штрихи"},{value:"short-dash",label:"Короткие штрихи"},{value:"dash-double-dot",label:"Штрих-две точки"},{value:"thick",label:"Толстая"},{value:"double-dash",label:"Двойная штриховая"}
];
export function relationAppearance(line:string){
 const dash:Record<string,string>={dash:"10 6",dot:"1 7","dash-dot":"13 5 1 5","long-dash":"22 9","short-dash":"5 5","dash-double-dot":"13 5 1 5 1 5","double-dash":"13 7"};
 const double=line==="double"||line==="double-dash";
 return {dash:dash[line],double,width:double?6:line==="thick"?5:3.5};
}
export function RelationSample({color,line}:{color:string,line:string}){
 const a=relationAppearance(line);
 return <svg className="relation-line-sample" width="46" height="14" viewBox="0 0 46 14" aria-hidden="true"><path d="M3 7H43" stroke={color} strokeWidth={a.width} strokeDasharray={a.dash} strokeLinecap="round" fill="none"/>{a.double&&<path d="M3 7H43" stroke="var(--surface)" strokeWidth={2} strokeDasharray={a.dash} fill="none"/>}</svg>
}
