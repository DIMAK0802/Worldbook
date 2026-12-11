// Serve the production build on loopback. Never open or write any user's project.
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const root=path.resolve(__dirname,'../dist');
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.woff2':'font/woff2','.woff':'font/woff','.webp':'image/webp','.png':'image/png','.wasm':'application/wasm','.svg':'image/svg+xml'};
http.createServer((req,res)=>{
 try{
  const pathname=new URL(req.url,'http://127.0.0.1').pathname;
  if(pathname==='/favicon.ico'){res.writeHead(204);return res.end()}
  const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':decodeURIComponent(pathname)));
  if(!file.startsWith(root+path.sep))throw Error('Outside fixture');
  const body=fs.readFileSync(file);
  res.setHeader('content-type',mime[path.extname(file)]||'application/octet-stream');res.end(body);
 }catch{res.writeHead(404);res.end()}
}).listen(48723,'127.0.0.1');
