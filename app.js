const $=s=>document.querySelector(s), dialog=$('dialog'), content=$('#content')
const esc=v=>String(v||'정보 없음').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
function portrait(i){
 const cat=i%2, coat=['#d89350','#8b8988','#fff6dc','#edaa64','#685142','#fffcf6','#97644b','#585963'][i%8]
 return '<svg class="pic" viewBox="0 0 300 210" xmlns="http://www.w3.org/2000/svg" style="background:'+['#f8dfb7','#d6e6ed','#dce6ce','#f6d4ca'][i%4]+'"><g transform="rotate('+((i%3-1)*7)+' 150 130)" fill="'+coat+'"><ellipse cx="150" cy="224" rx="75" ry="68"/><path d="M92 171 Q150 205 208 171" stroke="#28765e" stroke-width="15"/><circle cx="150" cy="192" r="10" fill="#ffd05f"/><ellipse cx="150" cy="109" rx="81" ry="75"/>'+[1,-1].map(k=>'<g transform="translate(150 0) scale('+k+' 1)">'+(cat?'<path d="M-77 100 L-73 13 Q-70 6 -20 50"/><path fill="#efa899" d="M-66 66 L-64 31 L-39 49"/>':'<path fill="#613c2d" d="M-43 47 Q-94 20 -109 114 Q-107 151 -77 133Z"/>')+'<circle fill="#30261f" cx="-32" cy="107" r="9"/><circle fill="white" cx="-34" cy="104" r="3"/></g>').join('')+'<ellipse fill="#fffbef" cx="150" cy="141" rx="36" ry="27"/><path fill="#352a22" d="M138 130 Q150 123 162 130 Q150 151 138 130"/><path d="M130 145 Q140 156 150 141 Q160 156 170 145" fill="none" stroke="#352a22" stroke-width="3"/></g></svg>'
}
$('#hero').insertAdjacentHTML('beforeend',portrait(2).replace('#dce6ce','transparent'))
const day=86400000
const today=()=>Math.floor((Date.now()+9*3600000)/day)
const sampleDate=offset=>new Date((today()+offset)*day).toISOString().slice(0,10).replaceAll('-','')
function daysLeft(a){
 const raw=String(a.noticeEdt||'').replaceAll('-','')
 if(!/^\d{8}$/.test(raw))return Infinity
 const t=Date.UTC(+raw.slice(0,4),+raw.slice(4,6)-1,+raw.slice(6))
 return new Date(t).toISOString().slice(0,10).replaceAll('-','')===raw?t/day-today():Infinity
}
const period=$('#period')
function phase(a){
 const left=daysLeft(a)
 if(left===Infinity)return 'unknown'
 if(left<0)return 'past'
 return Number(a.noticeSdt)>Number(sampleDate(0))?'future':'open'
}
function badge(a){
 const n=daysLeft(a)
 const label=phase(a)==='future'?'공고 예정':n===Infinity?'공고 종료일 미상':n<0?'공고 종료 · 보호소 문의':n===0?'오늘 공고 마감':'공고 마감 D-'+n
 return '<span class="deadline '+(n>=0&&n<=3?'soon':'')+'">'+label+'</span>'
}
const data=window.snapshot, animals=data?.items??['진도 믹스','한국 고양이','말티즈','치즈 태비','푸들','페르시안','믹스견','코리안 숏헤어'].map((kindNm,i)=>({i,noticeSdt:sampleDate(-2),noticeEdt:sampleDate([6,1,0,4,3,7,2,5][i]),kindNm,desertionNo:'demo'+i,upKindNm:i%2?'고양이':'개',orgNm:['서울 마포구','경기 수원시','부산 동래구'][i%3],careNm:'예시 동물보호센터',processState:'보호중',sexCd:i%3?'F':'M',age:(2025-i)+'년생',specialMark:'화면 체험용 가상 공고입니다.'}))
let user,db,auth,fs,au,unsubscribe,favs=new Map(),only=false,type=0
const id=a=>String(a.desertionNo), area=$('#area'),query=$('#query'), grid=$('#grid')
const region=a=>(a.orgNm||a.careAddr||'').split(' ')[0]
const photo=a=>a.i!=null?portrait(a.i):/^https?:\/\//.test(a.popfile1||a.popfile)?'<img loading="lazy" decoding="async" class="pic" alt="구조동물 사진" src="'+esc((a.popfile1||a.popfile).replace(/^http:/,'https:'))+'">':'<span class="info">사진 미등록</span>'
const sex=a=>({F:'암컷',M:'수컷'})[a.sexCd]||'성별 미상'
function shelterAddress(a){
 const raw=String(a.careAddr||'').trim().replace(/\s+/g,' ')
 return raw.match(/^.*?(?:로|길|동|리|가|읍|면)\s*\d+(?:-\d+)?(?=번지|\s|$|\()/)?.[0]||raw.split(/[(,]|문의|전화/)[0].trim()
}
let sdkReady
function loadKakao(){
 if(!sdkReady)sdkReady=new Promise((resolve,reject)=>{
  const script=document.createElement('script')
  script.src='https://dapi.kakao.com/v2/maps/sdk.js?autoload=false&libraries=services&appkey='+encodeURIComponent(window.kakaoMapKey)
  script.onerror=reject
  script.onload=()=>window.kakao?.maps?.load?window.kakao.maps.load(()=>resolve(window.kakao.maps)):reject()
  document.head.append(script)
 }).catch(err=>{sdkReady=null;throw err})
 return sdkReady
}
async function showLocation(a){
 const box=content.querySelector('.mapbox')
 if(!box)return
 const address=shelterAddress(a)
 const current=()=>box.isConnected&&dialog.open
 function fallback(){
  if(!current())return
  const frame=document.createElement('iframe')
  frame.title='보호소 주소 검색 지도'
  frame.referrerPolicy='no-referrer'
  frame.src='https://www.google.com/maps?hl=ko&z=14&output=embed&q='+encodeURIComponent(address)
  box.replaceChildren(frame)
 }
 if(!window.kakaoMapKey||location.protocol==='file:')return fallback()
 let timer
 try{
  const [maps,point]=await Promise.race([
   loadKakao().then(m=>new Promise((resolve,reject)=>{
    new m.services.Geocoder().addressSearch(address,(list,status)=>{
     if(status!==m.services.Status.OK||!list?.length)return reject()
     resolve([m,new m.LatLng(+list[0].y,+list[0].x)])
    })
   })),
   new Promise((_,reject)=>{timer=setTimeout(reject,7000)})
  ])
  if(!current())return
  box.replaceChildren()
  const map=new maps.Map(box,{center:point,level:4,scrollwheel:false})
  new maps.Marker({map,image:pinImage(maps),position:point,title:a.careNm})
  map.addControl(new maps.ZoomControl(),maps.ControlPosition.RIGHT)
  content.querySelector('.directions a:last-child').href='https://map.kakao.com/link/map/'+encodeURIComponent(a.careNm||address)+','+point.getLat()+','+point.getLng()
 }catch{fallback()}finally{clearTimeout(timer)}
}
function shelterMap(a){
 const address=shelterAddress(a)
 if(!address)return '<p>등록된 보호소 주소가 없어 지도를 표시할 수 없어요.</p>'
 const q=encodeURIComponent(address)
 return '<div class="shelter"><h3>보호소 위치</h3><b>'+esc(a.careNm)+'</b><p>'+esc(a.careAddr)+'</p>'+
 '<div class="mapbox" role="region" aria-label="보호소 위치 지도">지도를 불러오는 중…</div>'+
 '<p>보호소 주소로 검색한 대략적인 위치예요. 방문 전 보호소에 확인해 주세요.</p>'+
 '<div class="directions"><a target="_blank" rel="noopener noreferrer" href="https://map.naver.com/p/search/'+q+'">네이버 지도 ↗</a><a target="_blank" rel="noopener noreferrer" href="https://map.kakao.com/link/search/'+q+'">카카오맵 ↗</a></div>'+
 '<p>보호소 문의　'+esc(a.careTel)+'</p></div>'
}
const atlas=$('#atlas'), canvas=$('#canvas'), sites=$('#sites'), progress=$('#progress')
const coordinates=new Map(),approx=new Set()
let groups=new Map(),selected='',overview,pins=[],revision=0,scheduled
const pinImages=new Map(), markerAddresses=new WeakMap()
function pinImage(m,active=false,level=4){
 const width=active?40:level>=12?17:level>=9?23:30
 if(pinImages.has(width))return pinImages.get(width)
 const icon=document.createElement('canvas')
 icon.width=80;icon.height=96
 const ctx=icon.getContext('2d')
 ctx.scale(2,2)
 ctx.shadowColor='rgba(47,20,22,.48)'
 ctx.shadowBlur=6
 ctx.shadowOffsetY=3
 ctx.beginPath()
 ctx.moveTo(20,43)
 ctx.bezierCurveTo(17,39,4,27,4,18)
 ctx.arc(20,18,16,Math.PI,2*Math.PI)
 ctx.bezierCurveTo(36,27,23,39,20,43)
 ctx.closePath()
 ctx.lineJoin='round'
 ctx.fillStyle=active?'#48209a':'#de3044'
 ctx.fill()
 ctx.shadowColor='transparent'
 ctx.strokeStyle='white';ctx.lineWidth=3;ctx.stroke()
 ctx.beginPath();ctx.arc(20,18,6,0,Math.PI*2)
 ctx.fillStyle=active?'#ffe575':'white';ctx.fill()
 const img=new m.MarkerImage(icon.toDataURL(),new m.Size(width,width*1.2),{offset:new m.Point(width/2,Math.round(width*43/40))})
 pinImages.set(width,img)
 return img
}
function highlightPins(){
 for(const pin of pins){
  const active=markerAddresses.get(pin)===selected
  pin.setImage(pinImage(window.kakao.maps,active,overview.getLevel()))
  pin.setZIndex(active?20:1)
 }
}
function choose(address){
 selected=address
 highlightPins()
 render()
 if(!address)queueMap()
 if(address&&overview&&coordinates.has(address)){
  overview.setLevel(approx.has(address)?8:5)
  overview.setCenter(coordinates.get(address))
 }
}
$('#unpick').onclick=()=>choose('')
function updateAtlas(rows){
 const next=new Map()
 for(const animal of rows){
  const addr=shelterAddress(animal)
  if(!addr)continue
  if(!next.has(addr))next.set(addr,[])
  next.get(addr).push(animal)
 }
 const changed=[...next.keys()].join('|')!==[...groups.keys()].join('|')||[...next].some(([k,v])=>groups.get(k)?.length!==v.length)
 groups=next
 if(!groups.has(selected))selected=''
 $('#total').textContent=groups.size+'곳'
 $('#unpick').hidden=!selected
 if(selected)$('#unpick').textContent=groups.get(selected)[0].careNm+' · '+groups.get(selected).length+'마리　× 선택 해제'
 sites.replaceChildren()
 for(const [addr,group] of groups){
  const btn=document.createElement('button')
  btn.classList.toggle('active',addr===selected)
  btn.innerHTML=esc(group[0].careNm)+' · '+group.length+'마리<small>'+esc(addr)+(approx.has(addr)?' · 인근 표시':'')+'</small>'
  btn.dataset.addr=addr
  btn.append(document.createElement('span'))
  btn.onclick=()=>choose(selected===addr?'':addr)
  sites.append(btn)
 }
 rankSites()
 if(changed)queueMap()
 return selected?groups.get(selected):rows
}
function queueMap(){
 const rev=++revision
 clearTimeout(scheduled)
 if(atlas.open)scheduled=setTimeout(()=>drawMap(rev),180)
}
atlas.ontoggle=queueMap
async function drawMap(rev){
 const current=()=>atlas.open&&rev===revision
 pins.forEach(pin=>pin.setMap(null));pins=[]
 progress.textContent='보호소 위치를 확인하고 있어요.'
 if(!groups.size){progress.textContent='표시할 보호소가 없어요.';return}
 try{
  if(location.protocol==='file:')throw Error()
  const m=await Promise.race([loadKakao(),new Promise((_,fail)=>setTimeout(fail,9000))])
  if(!current())return
  if(!overview){
   canvas.replaceChildren()
   overview=new m.Map(canvas,{center:new m.LatLng(36,127.8),level:14,scrollwheel:false})
   m.event.addListener(overview,"zoom_changed",highlightPins)
   overview.addControl(new m.ZoomControl(),m.ControlPosition.RIGHT)
  }
  overview.relayout()
  const geocoder=new m.services.Geocoder(), bounds=new m.LatLngBounds()
  function fit(){
   if(selected&&coordinates.has(selected)){overview.setLevel(approx.has(selected)?8:5);overview.setCenter(coordinates.get(selected))}
   else if(pins.length===1){overview.setLevel(5);overview.setCenter(pins[0].getPosition())}
   else if(pins.length)overview.setBounds(bounds,32,32,26,32)
  }
  let count=0,near=0
  for(const [addr,group] of groups){
   if(!current())return
   let point=coordinates.get(addr)
   if(!point){
    const search=text=>new Promise(resolve=>{
     const timeout=setTimeout(()=>resolve(null),4500)
     geocoder.addressSearch(text,(result,status)=>{
      clearTimeout(timeout)
      const hit=result?.[0]
      resolve(status===m.services.Status.OK&&hit?new m.LatLng(+hit.y,+hit.x):null)
     })
    })
    point=await search(addr)
    if(!point&&current()){
     const parts=addr.split(' ')
     for(let n=parts.length-1;n>=2;n--){
      point=await search(parts.slice(0,n).join(' '))
      if(point){approx.add(addr);break}
     }
    }
    if(point)coordinates.set(addr,point)
    if(!current())return
   }
   if(point){
    if(approx.has(addr)){
     near++
     [...sites.children].find(b=>b.dataset.addr===addr).querySelector('small').textContent=addr+' · 인근 표시'
    }
    const pin=new m.Marker({map:overview,image:pinImage(m,addr===selected,overview.getLevel()),zIndex:addr===selected?20:1,position:point,title:(approx.has(addr)?'인근 위치 · ':'')+group[0].careNm+' · '+group.length+'마리'})
    markerAddresses.set(pin,addr)
    pins.push(pin);bounds.extend(point)
    m.event.addListener(pin,'click',()=>{
     choose(addr)
     sites.querySelector('.active')?.scrollIntoView({block:'nearest'})
    })
   }
   count++
   progress.textContent='위치 확인 중 '+count+' / '+groups.size
  }
  rankSites()
  fit()
  highlightPins()
  progress.textContent='지도 표시 '+pins.length+' / '+groups.size+'곳'+(near?' (인근 위치 '+near+'곳)':'')+' · 핀이나 목록을 눌러 동물을 보세요.'+(pins.length<groups.size?' 위치 미확인 시설은 목록에서 선택하세요.':'')
 }catch{
  if(current())progress.textContent='지도를 불러오지 못했어요. 보호소 목록에서 선택해 주세요.'
 }
}
let prefs=[],visibleRows=[],origin=null,locationRequest=0
const species=a=>/고양이/.test(a.upKindNm||a.kindFullNm)?'고양이':/^개|\[개\]/.test(a.upKindNm||a.kindFullNm)?'강아지':'기타'
const criteria=[
 ['종류',['강아지','고양이','기타'],species],
 ['나이',['0~1세','2~6세','7세 이상'],a=>{
  const n=Number(sampleDate(0).slice(0,4))-parseInt(a.age)
  return !Number.isFinite(n)||n<0?'':n<2?'0~1세':n<7?'2~6세':'7세 이상'
 }],
 ['체중',['5kg 미만','5~15kg 미만','15kg 이상'],a=>{
  const n=parseFloat(a.weight)
  return !(n>0)?'':n<5?'5kg 미만':n<15?'5~15kg 미만':'15kg 이상'
 }],
 ['지역',[...new Set(animals.map(region).filter(Boolean))].sort(),region]
]
function score(a){
 const choices=criteria.filter((c,i)=>prefs[i])
 return choices.length?Math.round(100*criteria.filter((c,i)=>prefs[i]&&c[2](a)===prefs[i]).length/choices.length):0
}
function popup(markup){
 content.innerHTML=markup
 dialog.showModal()
 dialog.scrollTop=0
}
$('#match').onclick=()=>{
 popup('<h2>맞춤 추천</h2><p>현재 검색 결과에서 선택한 조건과 많이 일치하는 순서로 보여드려요. 나이는 출생 연도로 계산하고, 정보가 없으면 일치에서 제외해요.</p><form id="choices">'+criteria.map(([label,options],i)=>'<label>'+label+'<select><option value="">상관없음</option>'+options.map(v=>'<option '+(prefs[i]===v?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label>').join('')+'<button class="primary">추천순으로 보기</button><button type="button" id="off">추천 해제</button></form>')
 $('#choices').onsubmit=e=>{
  e.preventDefault()
  prefs=[...content.querySelectorAll('select')].map(x=>x.value)
  $('#sort').value=''
  dialog.close();render()
 }
 $('#off').onclick=()=>{prefs=[];dialog.close();render()}
}
function graph(label,field){
 const values=new Map()
 visibleRows.forEach(a=>{const k=field(a)||'미상';values.set(k,(values.get(k)||0)+1)})
 return '<h3>'+label+'</h3>'+[...values].sort((a,b)=>b[1]-a[1]).map(([name,count])=>'<div class="bar"><span>'+esc(name)+'</span><i><u style="width:'+100*count/visibleRows.length+'%"></u></i><strong>'+count+'마리</strong></div>').join('')
}
$('#stats').onclick=()=>{
 const open=visibleRows.filter(a=>phase(a)==='open').length
 popup('<h2>구조동물 통계</h2><p>현재 목록 '+visibleRows.length+'마리 기준 · 공고 중 '+open+'마리</p>'+(visibleRows.length?graph('종류',species)+graph('성별',sex)+graph('지역',region):'<p>조건에 맞는 동물이 없어요.</p>'))
}
function distance(addr){
 const p=coordinates.get(addr)
 if(!origin||!p)return Infinity
 const rad=Math.PI/180
 const h=Math.sin((p.getLat()-origin.latitude)*rad/2)**2+Math.cos(origin.latitude*rad)*Math.cos(p.getLat()*rad)*Math.sin((p.getLng()-origin.longitude)*rad/2)**2
 return 12742*Math.asin(Math.sqrt(Math.min(1,h)))
}
function rankSites(){
 const buttons=[...sites.children]
 for(const b of buttons){
  const km=distance(b.dataset.addr)
  b.querySelector('span').textContent=Number.isFinite(km)?' · 약 '+km.toFixed(1)+'km':''
 }
 if(origin)buttons.sort((a,b)=>distance(a.dataset.addr)-distance(b.dataset.addr)).forEach(b=>sites.append(b))
}
function clearLocation(){
 locationRequest++;origin=null
 $('#near').textContent='◎ 내 주변'
 $('#near').disabled=false
 $('#geo').textContent=''
}
$('#near').onclick=()=>{
 if(origin){clearLocation();render();return}
 atlas.open=true
 const msg=$('#geo'),button=$('#near'),request=++locationRequest
 button.disabled=true
 msg.textContent='현재 위치를 확인하고 있어요. 위치는 저장하지 않아요.'
 const fail=()=>{if(request!==locationRequest)return;button.disabled=false;msg.textContent='위치를 확인할 수 없어요. 위치 권한을 허용하거나 지역을 선택해 주세요.'}
 if(!navigator.geolocation)return fail()
 navigator.geolocation.getCurrentPosition(({coords})=>{
  if(request!==locationRequest)return
  origin=coords;button.disabled=false;button.textContent='거리순 해제'
  msg.textContent='보호소 목록을 직선거리순으로 정렬해요. 인근 표시 시설은 거리도 대략적이에요.'
  rankSites()
 },fail,{timeout:10000,maximumAge:60000})
}
function notePanel(a){
 const panel=document.createElement('div')
 panel.className='note'
 content.querySelector('.shelter')?.before(panel)
 if(!panel.isConnected)content.append(panel)
 panel.innerHTML='<b>나만의 메모</b>'
 if(!user){
  panel.insertAdjacentHTML('beforeend','<button>로그인 후 메모 쓰기</button>')
  panel.querySelector('button').onclick=()=>login()
  return
 }
 const uid=user.uid
 panel.insertAdjacentHTML('beforeend','<textarea maxlength="500" aria-label="나만의 메모" placeholder="보호소에 물어볼 내용을 적어 보세요."></textarea><p role="status">메모는 내 찜에 저장돼요. 찜을 해제하면 함께 삭제돼요.</p><button class="primary">메모 저장</button> <button>메모 삭제</button>')
 const input=panel.querySelector('textarea'),msg=panel.querySelector('p'),[save,remove]=panel.querySelectorAll('button')
 input.value=favs.get(id(a))?.note||''
 remove.hidden=!input.value
 async function write(deleting){
  if(uid!==user?.uid)return
  const note=input.value.trim()
  if(!deleting&&!note){msg.textContent='메모를 입력해 주세요.';return}
  const ref=fs.doc(db,'users',uid,'favorites',id(a))
  save.disabled=remove.disabled=true
  msg.textContent='저장 중…'
  try{
   if(deleting){await fs.updateDoc(ref,{note:fs.deleteField()});input.value=''}
   else await fs.setDoc(ref,{...a,note},{merge:true})
   msg.textContent=deleting?'메모를 삭제했어요.':'내 찜에 저장했어요.'
   remove.hidden=deleting
  }catch{msg.textContent='저장하지 못했어요. 연결을 확인해 주세요.'}
  finally{save.disabled=remove.disabled=false}
 }
 save.onclick=()=>write(false)
 remove.onclick=()=>write(true)
}

function render(){
 const list=only?[...favs.values()]:animals, prev=area.value
 area.replaceChildren(new Option('전국',''),...[...new Set(list.map(region).filter(Boolean))].sort().map(x=>new Option(x,x)))
 area.value=prev; if(area.selectedIndex<0)area.selectedIndex=0
 let rows=list.filter(a=>{
 if(period.value&&phase(a)!==period.value)return false
 const k=a.upKindNm||a.kindFullNm||a.kindNm||''
 return (!type||type===(/고양이/.test(k)?2:/^개|\[개\]/.test(k)?1:3))&&(!area.value||region(a)===area.value)&&[a.kindNm,a.orgNm,a.careNm,a.careAddr,a.happenPlace].join(' ').includes(query.value.trim())
 })
 rows.sort((a,b)=>Number(phase(b)==='open')-Number(phase(a)==='open'))
 if($('#sort').value){
  const rank=a=>phase(a)==='open'?daysLeft(a):Infinity
  rows.sort((a,b)=>rank(a)-rank(b))
 }
 const matching=prefs.some(Boolean)
 $('#match').classList.toggle('active',matching)
 $('#match').textContent=matching?'✦ 추천 설정':'✦ 맞춤 추천'
 if(matching)rows.sort((a,b)=>score(b)-score(a))
 rows=updateAtlas(rows)
 visibleRows=rows
 $('#saved').classList.toggle('active',only)
 $('#status').textContent=(only?'내 찜 · 저장 당시 정보':data?'수집 공고 '+animals.length+'건 · '+new Date(data.time).toLocaleString('ko-KR')+' 갱신':'예시 데이터 · 실제 공고가 아닙니다')+'　/　'+rows.length+'마리'
 grid.replaceChildren()
 if(!rows.length)grid.textContent=only&&!list.length?'공고의 하트를 눌러 관심 동물을 저장하세요.':'검색 조건을 바꿔 보세요.'
 rows.forEach(a=>{
 const card=document.createElement('article'), liked=favs.has(id(a))
 card.innerHTML='<button>'+photo(a)+'<span class="info">'+(matching?'<span class="matchrate">조건 일치 '+score(a)+'%</span>':'')+'<em>'+esc(a.processState)+'</em><b>'+esc(a.kindNm)+'</b><br>'+sex(a)+' · '+esc(a.age)+'<br>'+esc(a.orgNm)+(favs.get(id(a))?.note?' · 메모 있음':'')+badge(a)+'</span></button><button class="heart" aria-label="'+(liked?'찜 삭제':'찜 추가')+'">'+(liked?'♥':'♡')+'</button>'
 card.firstChild.onclick=()=>{
 content.innerHTML='<h2>'+esc(a.kindNm)+'</h2>'+photo(a)+badge(a)+'<p>'+[sex(a),a.age,a.weight,a.colorCd].filter(Boolean).map(esc).join(' · ')+'</p>'+[['공고번호',a.noticeNo],['공고 기간',[a.noticeSdt,a.noticeEdt].filter(Boolean).join(' ~ ')],['발견 장소',a.happenPlace],['특징',a.specialMark]].map(([k,v])=>'<p>'+k+'　'+esc(v)+'</p>').join('')+shelterMap(a)
 dialog.showModal()
 dialog.scrollTop=0
 notePanel(a)
 showLocation(a)
 }
 card.lastChild.onclick=async()=>{
 if(!user)return login()
 if(liked&&favs.get(id(a))?.note&&!confirm('찜을 해제하면 작성한 메모도 삭제돼요. 해제할까요?'))return
 try{const ref=fs.doc(db,'users',user.uid,'favorites',id(a));await(liked?fs.deleteDoc(ref):fs.setDoc(ref,a))}catch{alert('찜 저장 실패 · Firestore 권한을 확인하세요.')}
 }
 grid.append(card)
 })
 grid.querySelectorAll('img').forEach(img=>img.onerror=()=>img.replaceWith(Object.assign(document.createElement('div'),{className:'pic',textContent:'사진 준비 중',style:'display:grid;place-items:center;color:#607369'})))
}
function reset(){prefs=[];clearLocation();selected='';highlightPins();period.value="";$("#sort").value="";type=0;query.value=area.value='';$('nav button').click()}
document.querySelectorAll('nav button').forEach((b,i)=>b.onclick=()=>{type=i;$('nav .active').classList.remove('active');b.classList.add('active');render()})
$('#clear').onclick=reset
period.onchange=render
$('#sort').onchange=()=>{prefs=[];render()}
query.oninput=area.onchange=render
$('#saved').onclick=()=>{if(!user)return login();only=!only;reset()}
$('#close').onclick=()=>dialog.close()
$('#account').onclick=()=>user?au.signOut(auth):login()
render()
function login(join=false){
 content.innerHTML='<h2>'+(join?'회원가입':'로그인')+'</h2><form>'+(join?'<input name="nick" placeholder="이름" required maxlength="30">':'')+'<input type="email" name="email" placeholder="이메일" required><input name="pw" type="password" minlength="6" placeholder="비밀번호 6자 이상" required><button class="primary">'+(join?'가입하기':'로그인')+'</button><p role="alert"></p></form><button id="switch">'+(join?'로그인으로 돌아가기':'회원가입')+'</button>'
 $('#switch').onclick=()=>login(!join)
 if(!dialog.open)dialog.showModal()
 const form=$('form'),msg=$('form p')
 if(!auth)msg.textContent='Firebase 연결이 필요합니다. README의 설정 방법을 확인하세요.'
 form.onsubmit=async e=>{
 e.preventDefault()
 if(!auth)return
 const {nick,email,pw}=form.elements
 if(join&&!nick.value.trim()){msg.textContent='이름을 입력하세요.';return}
 const submit=$('form button');submit.disabled=true
 try{
 if(join){
 const result=await au.createUserWithEmailAndPassword(auth,email.value.trim(),pw.value)
 await au.updateProfile(result.user,{displayName:nick.value.trim()})
 $('#who').textContent=result.user.displayName+'님'
 }else await au.signInWithEmailAndPassword(auth,email.value.trim(),pw.value)
 dialog.close()
 }catch(err){msg.textContent=({'auth/email-already-in-use':'이미 가입한 이메일입니다.','auth/invalid-credential':'이메일과 비밀번호를 확인하세요.','auth/invalid-email':'이메일 형식을 확인하세요.'})[err.code]||'인증 오류 '+err.code}finally{submit.disabled=false}
 }
}
async function connect(){
 const sdk=name=>import('https://www.gstatic.com/firebasejs/10.14.1/firebase-'+name+'.js')
 const app=(await sdk('app')).initializeApp(window.firebaseConfig)
 au=await sdk('auth');fs=await sdk('firestore');db=fs.getFirestore(app);auth=au.getAuth(app)
 au.onAuthStateChanged(auth,u=>{
 unsubscribe?.();user=u;favs.clear();only=false;dialog.close()
 $('#who').textContent=u?(u.displayName||u.email)+'님':''
 $('#account').textContent=u?'로그아웃':'로그인'
 reset()
 if(u)unsubscribe=fs.onSnapshot(fs.collection(db,'users',u.uid,'favorites'),snap=>{
 favs=new Map(snap.docs.map(d=>[d.id,d.data()]));render()
 },()=>alert('찜 목록을 읽을 수 없습니다. Firestore 규칙을 확인하세요.'))
 })
}
if(window.firebaseConfig)connect().catch(()=>alert('Firebase 연결 실패'))


