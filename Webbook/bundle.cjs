const fs=require('fs'),path=require('path'),esbuild=require('esbuild');
const root=__dirname;
const options={stdin:{contents:fs.readFileSync(path.join(root,'src.tsx'),'utf8'),loader:'tsx',resolveDir:root},bundle:true,minify:true,write:false,target:'es2022',define:{'process.env.NODE_ENV':'"production"'},legalComments:'eof',plugins:[{name:'workspace-resolver',setup(build){
build.onResolve({filter:/.*/},a=>{let file;if(a.path==='lucide-react')file=path.join(root,'node_modules/lucide-react/dist/esm/lucide-react.mjs');else if(a.path.startsWith('.') && fs.existsSync(path.resolve(a.resolveDir||root,a.path+'.tsx')))file=path.resolve(a.resolveDir||root,a.path+'.tsx');else file=require.resolve(a.path,{paths:[a.resolveDir||root]});return {path:file,namespace:'workspace',sideEffects:!file.includes('lucide-react')}});
build.onLoad({filter:/.*/,namespace:'workspace'},a=>({contents:fs.readFileSync(a.path,'utf8'),resolveDir:path.dirname(a.path),loader:a.path.endsWith('.json')?'json':a.path.endsWith('.tsx')?'tsx':a.path.endsWith('.ts')?'ts':'js'}));
}}]};
esbuild.build(options).then(r=>{fs.writeFileSync(path.join(root,'dist/app.js'),r.outputFiles[0].contents);console.log('Frontend bundle:',r.outputFiles[0].contents.length,'bytes')}).catch(e=>{console.error(e);process.exitCode=1});
