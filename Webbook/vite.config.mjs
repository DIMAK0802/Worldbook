import {defineConfig} from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
export default defineConfig({
  base:'./',
  plugins:[{name:'worldbook-pdf-assets',configureServer(server){
    server.middlewares.use((req,res,next)=>{
      const match=/^\/pdf-assets\/(cmaps|standard_fonts|iccs|wasm)\/([A-Za-z0-9_.-]+)$/.exec((req.url||'').split('?')[0]);
      if(!match||match[2]==='.'||match[2]==='..')return next();
      const file=fileURLToPath(new URL('./node_modules/pdfjs-dist/'+match[1]+'/'+match[2],import.meta.url));
      if(!fs.existsSync(file)||!fs.statSync(file).isFile())return next();
      res.setHeader('Content-Type',match[2].endsWith('.wasm')?'application/wasm':match[2].endsWith('.mjs')?'text/javascript':'application/octet-stream');
      fs.createReadStream(file).pipe(res);
    });
  },generateBundle(){
    const root=fileURLToPath(new URL('./node_modules/pdfjs-dist/',import.meta.url));
    for(const folder of ['cmaps','standard_fonts','iccs','wasm']){
      const dir=path.join(root,folder);
      for(const name of fs.readdirSync(dir)){
        const file=path.join(dir,name);
        if(fs.statSync(file).isFile()) this.emitFile({type:'asset',fileName:'pdf-assets/'+folder+'/'+name,source:fs.readFileSync(file)});
      }
    }
  }}],
  build:{
    outDir:'dist',emptyOutDir:true,target:'es2022',
    rollupOptions:{output:{entryFileNames:'app.js',chunkFileNames:'chunks/[name]-[hash].js',assetFileNames:'[name]-[hash][extname]'}}
  },
  server:{host:'127.0.0.1',strictPort:true}
});
