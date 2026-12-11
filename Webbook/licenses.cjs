const fs=require('fs'),path=require('path'),lock=require('./package-lock.json');
const out=['Worldbook - third-party frontend license notices','Generated from package-lock.json. Runtime dependencies only.',''];
for(const [key,p] of Object.entries(lock.packages)){
 if(!key||p.dev||p.optional)continue;
 const root=path.resolve(key);if(!fs.existsSync(root))continue;
 const files=fs.readdirSync(root).filter(n=>/^(license|licence|copying|notice)(\.|$)/i.test(n));
 out.push('='.repeat(68),key.replace(/^node_modules\//,'')+' '+p.version+' ('+(p.license||'see license')+')');
 for(const name of files){const file=path.join(root,name);if(fs.statSync(file).isFile())out.push(name,fs.readFileSync(file,'utf8'));}
}
fs.writeFileSync('../Portable/THIRD_PARTY_NOTICES.txt',out.join('\n')+'\n');
