import {writeFileSync} from 'node:fs'
const key=process.env.DATA_KEY?.trim()
if(!key)throw Error('DATA_KEY missing')
const items=new Map()
for(const [state,page] of [['notice',1],['notice',2],['protect',1]]){
 const url=new URL('https://apis.data.go.kr/1543061/abandonmentPublicService_v2/abandonmentPublic_v2')
 url.search=new URLSearchParams({serviceKey:decodeURIComponent(key),_type:'json',state,pageNo:page,numOfRows:100})
 const res=await fetch(url,{signal:AbortSignal.timeout(30000)})
 if(!res.ok)throw Error('HTTP '+res.status)
 const json=await res.json().catch(()=>null)
 const body=json?.response?.body
 if(!body)throw Error('Check API key and approval')
 const rows=body.items?.item||[]
 for(const a of [rows].flat()){
 if(!a.desertionNo)continue
 const fields='desertionNo popfile1 popfile kindNm kindFullNm upKindNm age sexCd weight colorCd careNm careAddr careTel orgNm happenPlace specialMark noticeNo noticeSdt noticeEdt processState'.split(' ')
 items.set(a.desertionNo,Object.fromEntries(fields.map(k=>[k,a[k]])))
 }

}
if(!items.size)throw Error('No records')
writeFileSync('animals.js','window.snapshot='+JSON.stringify({time:Date.now(),items:[...items.values()]}))

