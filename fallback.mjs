import {readFileSync,writeFileSync} from 'node:fs'
const prefix='window.snapshot='
const parse=s=>JSON.parse(s.trim().slice(prefix.length))
console.warn('::warning::Public API unavailable. Using last valid snapshot.')
const local=parse(readFileSync('animals.js','utf8'))
try{
 const res=await fetch('https://annagyeong.github.io/animalsRescue/animals.js',{signal:AbortSignal.timeout(8000)})
 if(res.ok){
  const previous=parse(await res.text())
  if(previous.time>local.time && Array.isArray(previous.items)&&previous.items.length)
   writeFileSync('animals.js',prefix+JSON.stringify(previous))
 }
}catch{console.warn('Keeping bundled snapshot')}
