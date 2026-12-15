import http from 'node:http'
import {readFile} from 'node:fs/promises'
const server=http.createServer(async(req,res)=>{
 const file=req.url==='/'?'index.html':req.url.slice(1)
 if(!['index.html','app.js','animals.js','config.js'].includes(file))return res.writeHead(404).end()
 try{
 const data=await readFile(new URL(file,import.meta.url))
 res.setHeader('Content-Type',file.endsWith('.html')?'text/html; charset=utf-8':'text/javascript; charset=utf-8')
 const key=process.env.KAKAO_JAVASCRIPT_KEY
 if(file==='config.js' && /^[a-f0-9]{32}$/i.test(key||'')){
  res.end(data.toString()+'\nwindow.kakaoMapKey='+JSON.stringify(key)+';')
 }else res.end(data)
 }catch{res.writeHead(404).end()}
})
server.listen(3000,'127.0.0.1',()=>console.log('http://localhost:3000/'))
