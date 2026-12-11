const fs=require('fs'),path=require('path'),cp=require('child_process');
const cache=require('C:/Program Files/nodejs/node_modules/npm/node_modules/cacache');
const root=path.join(process.env.LOCALAPPDATA,'npm-cache','_cacache');
(async()=>{for(const [name,version] of Object.entries({'react':'19.2.6','react-dom':'19.2.6','scheduler':'0.27.0','esbuild':'0.27.3','@esbuild/win32-x64':'0.27.3','typescript':'5.9.3','@types/react':'19.2.14','@types/react-dom':'19.2.3'})){
const url='https://registry.npmjs.org/'+name+'/-/'+name.split('/').pop()+'-'+version+'.tgz';
const data=await cache.get(root,'make-fetch-happen:request-cache:'+url);
const dest=path.join('node_modules',name); fs.mkdirSync(dest,{recursive:true});const temp=path.join(process.cwd(),'package.tmp.tgz');fs.writeFileSync(temp,data.data);await require('C:/Program Files/nodejs/node_modules/npm/node_modules/tar').x({file:temp,cwd:dest,strip:1});fs.unlinkSync(temp);console.log(name);
}})().catch(e=>{console.error(e);process.exit(1)});

