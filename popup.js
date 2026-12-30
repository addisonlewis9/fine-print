import {analyze,discover,kind,limit} from './engine.js'
const $=s=>document.querySelector(s),result=$('#result'),scan=$('#scan')
function el(parent,tag,text,cls){
 const n=document.createElement(tag)
 if(text)n.textContent=text
 if(cls)n.className=cls
 parent.append(n)
 return n
}
function source(parent,doc,label){
 if(!doc.href)return el(parent,'span',label)
 const a=el(parent,'a',label)
 a.href=doc.href;a.target='_blank';a.rel='noopener noreferrer'
}
function render(host,docs,missing=[]){
 result.replaceChildren()
 const {title,advice,names,hits,flagged}=analyze(docs)
 const card=el(result,'div','',flagged?'hero alert':'hero')
 el(card,'div',host,'eyebrow')
 el(card,'h1',title);el(card,'p',advice)
 el(result,'h2','Sources checked')
 for(const d of docs){
  const row=el(result,'div','','meta')
  source(row,d,d.tag+(d.href?' · '+new URL(d.href).hostname:''))
  row.append(' · '+(d.partial?'Partial text':'Text analyzed'))
 }
 if(!docs.length)el(result,'p','No readable policy was found. Open a privacy notice or terms page, then scan again.','empty')
 for(const d of missing){
  const row=el(result,'div','','meta')
  row.append(d.tag+' · '+d.reason+' — ');source(row,d,'Open and scan separately ↗')
 }
 if(!docs.length)return
 el(result,'h2','Potential recipients')
 if(!names.length)el(result,'p','No recipient category identified. Sharing may still occur.','meta')
 names.forEach(x=>el(result,'span',x,'chip'))
 el(result,'h2','Policy evidence')
 if(!hits.length)el(result,'p','No matching clauses found. This is not a safety signal.','empty')
 const groups=new Map()
 for(const hit of hits){
  if(!groups.has(hit.label))groups.set(hit.label,[])
  groups.get(hit.label).push(hit)
 }
 const priority=h=>['Caution','Conditional','Review','Choice','Denial'].indexOf(h.flag)
 const ordered=[...groups].map(([label,list])=>[label,list.sort((a,b)=>priority(a)-priority(b))]).sort((a,b)=>priority(a[1][0])-priority(b[1][0]))
 for(const [i,[label,list]] of ordered.entries()){
  const box=el(result,'details'),summary=el(box,'summary',label)
  el(summary,'span',list[0].flag,list[0].flag==='Caution'?'warn':'')
  box.open=i===0
  for(const h of list.slice(0,5)){
   el(box,'blockquote',h.quote.slice(0,650)+(h.quote.length>650?'…':''))
   const ref=el(box,'div','','meta')
   ref.append(h.flag+' · ');source(ref,h.doc,h.doc.tag+(h.doc.href?' ↗':''))
  }
  if(list.length>5)el(box,'p','Showing five excerpts. Read the policy for all clauses.','meta')
 }
}
// This runs only in the active tab, in Chrome’s isolated world.
function readPage(cap){
 const links=[...document.links].slice(0,1500).map(a=>[(a.innerText||a.getAttribute('aria-label')||'').slice(0,100),a.href]).filter(a=>typeof a[1]==='string')
 const title=document.querySelector('h1')?.innerText||document.title
 const text=(document.querySelector('main,article')||document.body).innerText||''
 return {links,title,href:location.href,text:text.slice(0,cap),partial:text.length>cap}
}
async function load(d){
 const r=await fetch(d.href,{credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(7500)})
 if(!r.ok||!/^text\/html/i.test(r.headers.get('content-type')||''))throw Error()
 const reader=r.body.getReader(),decoder=new TextDecoder()
 let html=''
 while(html.length<1500000){
  const {done,value}=await reader.read()
  if(done)break
  html+=decoder.decode(value,{stream:true})
 }
 await reader.cancel()
 const page=new DOMParser().parseFromString(html,'text/html')
 page.querySelectorAll('script,style,noscript,header,nav,footer,form,svg,template,[hidden]').forEach(n=>n.remove())
 const root=page.querySelector('main,article')||page.body
 root.querySelectorAll('p,li,br,h1,h2,h3,h4').forEach(n=>n.after('\n'))
 const text=root.textContent.replace(/\s+/g,' ').trim()
 if(text.length<130||!(kind(page.title)||kind(root.querySelector('h1')?.textContent||'')||/privacy (policy|notice)|terms (of|and)|cookie policy/i.test(text.slice(0,300))))throw Error()
 return {...d,text:text.slice(0,limit),partial:text.length>limit||html.length>=1500000}
}
async function start(){
 scan.disabled=true;result.textContent='Looking for policies…'
 try{
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true})
  if(!/^https?:\/\//.test(tab?.url||''))throw Error()
  const [{result:page}]=await chrome.scripting.executeScript({target:{tabId:tab.id},func:readPage,args:[limit]})
  const url=new URL(page.href)
  const tag=kind(page.title+' '+url.pathname.replace(/[-_/]+/g,' '))
  const docs=[],missing=[]
  if(tag&&page.text.trim().length>80)docs.push({...page,tag})
  const candidates=discover(page.links,page.href).filter(d=>!docs.some(x=>x.tag===d.tag))
  const outcomes=await Promise.all(candidates.map(async d=>{
    if(!d.local)return {...d,reason:'External policy'}
    if(new URL(d.href).search)return {...d,reason:'Link with parameters'}
    try{return await load(d)}catch{return {...d,reason:'Could not read automatically'}}
  }))
  for(const item of outcomes)(item.reason?missing:docs).push(item)
  render(url.hostname,docs,missing)
  chrome.tabs.sendMessage?.(tab.id,{type:'report',href:page.href,docs:docs.map(({tag,text})=>({tag,text}))}).catch(()=>{})
 }catch{result.textContent='Open a regular website in Chrome and click Fine Print again. Browser settings, restricted pages and PDFs may not be readable.'}
 finally{scan.disabled=false}
}
if(location.protocol==='chrome-extension:'){
const origins=['https://*/*','http://*/*'],id='fine-print-corner'
const toggle=$('#corner'),status=$('#status')
async function enabled(){
 return (await chrome.scripting.getRegisteredContentScripts({ids:[id]})).length>0
}
async function settings(){
 $('#automatic').hidden=false
 let on=await enabled()
 function label(){
  toggle.textContent=on?'Disable corner widget':'Enable corner widget'
  toggle.disabled=false
 }
 label()
 toggle.onclick=async()=>{
  toggle.disabled=true
  try{
   if(!on){
    if(!await chrome.permissions.request({origins})){status.textContent='Access declined. Click scans still work.';return}
    await chrome.scripting.registerContentScripts([{id,matches:origins,js:['corner.js'],runAt:'document_idle'}])
    const [tab]=await chrome.tabs.query({active:true,currentWindow:true})
    try{await chrome.scripting.executeScript({target:{tabId:tab.id},files:['corner.js']})}catch{}
    status.textContent='Enabled. Refresh other open pages to activate.'
   }else{
    await chrome.scripting.unregisterContentScripts({ids:[id]})
    const tabs=await chrome.tabs.query({})
    await Promise.allSettled(tabs.map(t=>chrome.tabs.sendMessage(t.id,{type:'stop'})))
    await chrome.permissions.remove({origins})
    status.textContent='Off. Refresh any remaining open pages to clear the widget.'
   }
  }catch{status.textContent='Check site access in Chrome extension settings and try again.'}
  finally{on=await enabled();label()}
 }
}
 settings().catch(()=>{})
 document.body.className='extension';scan.onclick=start;start()
}else{
 scan.hidden=true;$('#demo').hidden=false
 if(parent!==window)window.addEventListener('message',e=>{
  if(e.origin!==location.origin||e.source!==parent||typeof e.data?.text!=='string'||typeof e.data.host!=='string')return
  $('#demo').hidden=true
  scan.hidden=false
  scan.onclick=()=>{render(e.data.host,e.data.text?[{tag:'Privacy',text:e.data.text}]:[]);window.scrollTo(0,0)}
  scan.click()
 })
 const input=$('textarea')
 $('#run').onclick=()=>render('PASTED TEXT',input.value.trim()?[{tag:'Excerpt',text:input.value}]:[])
 $('#example').onclick=()=>{
 input.value='We may share your browsing history and device identifiers with advertising partners for targeted advertising. We do not sell your personal information. Our service providers receive account information for payment processing. We retain account records for 12 months. You can opt out of personalized ads in settings. These terms require binding arbitration.'
 render('FICTIONAL EXAMPLE',[{tag:'Privacy',text:input.value}])
 }
 $('#example').click()
}
