import http from 'node:http'
import fs from 'node:fs'
import {database} from './database.mjs'
import {handle} from '../lib/scores.js'
const {query}=await database()
const types={js:'text/javascript',html:'text/html',css:'text/css'}
const files=new Map(fs.readdirSync('client').map(name=>['/'+name,name]))
files.set('/','index.html')
http.createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://'+req.headers.host)
  if(url.pathname==='/api/scores'){
   const chunks=[]
   for await(const chunk of req)chunks.push(chunk)
   const request=new Request(url,{method:req.method,headers:req.headers,body:chunks.length?Buffer.concat(chunks):undefined})
   const r=await handle(request,query)
   res.writeHead(r.status,Object.fromEntries(r.headers))
   res.end(Buffer.from(await r.arrayBuffer()))
   return
  }
  const file=files.get(url.pathname)
  if(!file){res.writeHead(404);res.end();return}
  res.writeHead(200,{'Content-Type':types[file.split('.').at(-1)]+'; charset=utf-8'})
  res.end(fs.readFileSync('client/'+file))
 }catch{res.writeHead(500);res.end('Local server error')}
}).listen(Number(process.env.PORT)||5173,'127.0.0.1',function(){console.log('Driftwing running at http://127.0.0.1:'+this.address().port)})
