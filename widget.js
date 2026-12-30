// Bundled with engine.js for the isolated Chrome world and the preview.
function mount(container, sample){
 const demo=!!sample
 const host=document.createElement('div')
 host.style.cssText='all:initial!important;position:'+(demo?'absolute':'fixed')+'!important;bottom:14px!important;right:14px!important;z-index:2147483647!important;display:block!important;width:max-content!important;max-width:calc(100% - 28px)!important'
 const root=host.attachShadow({mode:'closed'})
 container.append(host)
 function add(parent,tag,text,cls){
  const n=document.createElement(tag)
  n.textContent=text||''
  if(cls)n.className=cls
  parent.append(n)
  return n
 }
 add(root,'style',`
 :host{color-scheme:light}*{box-sizing:border-box} [hidden]{display:none!important}
 div,section,button{font:14px/1.45 system-ui;color:#133f34;letter-spacing:normal;text-align:left}
 section,button{border:0;box-shadow:0 6px 30px #102d3033}
 section{background:#fffef6;width:min(342px,calc(100vw - 46px));max-width:100%;border:1px solid #cad7cc;border-radius:20px;padding:18px;margin-bottom:9px;max-height:min(490px,65vh);overflow:auto;overflow-wrap:anywhere}
 button{cursor:pointer;background:#103e33;color:white;border-radius:40px;padding:10px 15px;font-weight:650;display:flex;align-items:center;gap:9px;margin-left:auto}
 button:hover{background:#236552}button:focus-visible{outline:3px solid #5183ed}
 .mark{font:bold 22px Georgia;color:#d7ff90}.dot{width:10px;height:10px;border-radius:50%}
 h2{font:26px Georgia;margin:9px 0}h3{font:bold 11px monospace;letter-spacing:1px;text-transform:uppercase;margin:16px 0 6px}
 p{margin:7px 0;color:#485f57;font-size:13px}.line,.actions{display:flex;align-items:center;justify-content:space-between;gap:10px}
 .line{padding:6px 0;border-bottom:1px solid #d8e3d8}.actions{margin-top:14px}
 .actions button{margin:0;box-shadow:none;font-size:13px}.quiet{background:#e6eddf;color:#164635}.quiet:hover{background:#c9e3bd}
 summary{cursor:pointer;padding:6px 0;font-weight:600}blockquote{margin:4px 0 10px;padding-left:10px;border-left:3px solid #85b393;font-size:13px}
 .brand{font:bold 11px monospace;letter-spacing:1.6px;color:#437563}
 `)
 const box=add(root,'section')
 box.setAttribute('aria-label','Fine Print')
 const pill=add(root,'button')
 pill.type='button'
 add(pill,'span','F.','mark')
 const dot=add(pill,'span','','dot'),count=add(pill,'span')
 const domains=new Map()
 let mode='closed',notice='',docs=[],observer,resources,timer,stopped=false
 function record(name){
  if(name===location.hostname||!name)return
  if(domains.size<100||domains.has(name))domains.set(name,(domains.get(name)||0)+1)
 }
 function refresh(){
  count.textContent=domains.size+(domains.size===100?'+':'')+(domains.size===1?' host':' hosts')
  if(mode!=='details')return
  const list=box.querySelector('.hosts')
  if(!list)return
  list.replaceChildren()
  if(!domains.size)add(list,'p','No other hostnames observed yet.')
  for(const [name,n] of [...domains].sort((a,b)=>b[1]-a[1])){
   const line=add(list,'div',name,'line')
   add(line,'strong','×'+n)
  }
 }
 function show(next){
  mode=next
  box.replaceChildren()
  box.hidden=next==='closed'
  pill.setAttribute('aria-expanded',String(!box.hidden))
  const report=analyze(docs)
  const state=report.flagged?'Caution':report.hits.length?'Review':notice?'Consent prompt':'Unknown'
  dot.style.background=report.flagged?'#ff8978':report.hits.length||notice?'#ffda74':'#b7c6cc'
  refreshCountLabel()
  if(box.hidden)return
  add(box,'div','FINE PRINT   /   '+(demo?'SAMPLE':'ON DEVICE'),'brand')
  add(box,'h2',next==='prompt'?'Before you accept':sample?.host||location.hostname)
  if(next==='prompt'){
   add(box,'p',notice)
   add(box,'strong',report.flagged?'This wording raises a concern.':'Check your options before agreeing.')
  }else{
   add(box,'h3',docs[0]?.tag==='Prompt'?'Consent wording':'Policy review')
   add(box,'strong',docs.length?report.title:'Policy not scanned')
   if(!demo)add(box,'p','Click Fine Print in the Chrome toolbar to scan linked policies.')
   if(report.names.length)add(box,'p','Possible recipients · '+report.names.join(', '))
   const seen=new Set()
   for(const h of [...report.hits].sort((a,b)=>Number(b.flag==='Caution')-Number(a.flag==='Caution'))){
    if(seen.has(h.label))continue
    seen.add(h.label)
    const d=add(box,'details')
    add(d,'summary',h.label+' · '+h.flag)
    add(d,'blockquote',h.quote.slice(0,340))
   }
   add(box,'h3',demo?'Sample resource loads':'Live resource loads')
   add(box,'p','Other hostnames seen on this page, including subdomains. Loads may be cached. Counts cannot tell you what personal data was sent.')
   add(box,'div','','hosts')
   refresh()
  }
  const row=add(box,'div','','actions')
  function action(label,fn,cls){
   const b=add(row,'button',label,cls);b.type='button';b.onclick=fn
  }
  action(next==='prompt'?'Dismiss':'Hide on page',()=>next==='prompt'?show('closed'):destroy(),'quiet')
  action(next==='prompt'?'View details':'Close',()=>show(next==='prompt'?'details':'closed'))
  box.scrollTop=0
  function refreshCountLabel(){
   pill.title='Fine Print · '+state
   refresh()
  }
 }
 pill.onclick=()=>show(mode==='details'?'closed':'details')
 root.addEventListener('keydown',e=>{if(e.key==='Escape'){show('closed');pill.focus()}})
 function detect(){
  if(stopped||notice)return
  for(const el of document.querySelectorAll('label, [role="dialog"], dialog, button, [role="button"], input[type="checkbox"]')){
   if(!el.getClientRects().length||getComputedStyle(el).visibility!=='visible')continue
   const node=el.closest('label,dialog,[role="dialog"],[class*="cookie" i],[id*="cookie" i]')||el.parentElement||el
   if(node.querySelector('textarea,[contenteditable="true"]'))continue
   const text=(node.innerText||node.textContent||'').trim().replace(/\s+/g,' ')
   if(text.length>1500||!(/\b(agree|accept|consent|acknowledge|by continuing)\b/i.test(text)&&/\b(terms|cookies?|privacy policy|user agreement|tracking)\b/i.test(text)))continue
   notice=text.slice(0,220)+(text.length>220?'…':'')
   if(!docs.length)docs=[{tag:'Prompt',text}]
   observer?.disconnect()
   show('prompt')
   break
  }
 }
 function destroy(){
  stopped=true;clearTimeout(timer);observer?.disconnect();resources?.disconnect()
  host.remove();domains.clear();docs=[];notice=''
  if(!demo)chrome.runtime.onMessage.removeListener(message)
 }
 function message(msg){
  if(msg.type==='stop')destroy()
  if(msg.type==='report'&&msg.href===location.href){
   docs=msg.docs;show('details')
  }
 }
 show('closed')
 if(demo){
  docs=sample.text?[{tag:'Privacy',text:sample.text}]:[]
  sample.hosts.forEach(record)
  notice=sample.prompt
  show('prompt')
  return {destroy,load(name){if(!stopped){record(name);refresh()}}}
 }
 chrome.runtime.onMessage.addListener(message)
 resources=new PerformanceObserver(batch=>{
  for(const entry of batch.getEntries()){
   try{const u=new URL(entry.name);if(/^https?:$/.test(u.protocol))record(u.hostname)}catch{}
  }
  refresh()
 })
 resources.observe({type:'resource',buffered:true})
 observer=new MutationObserver(()=>{if(!timer)timer=setTimeout(()=>{timer=null;detect()},650)})
 observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','open','aria-hidden']})
 detect()
 return {destroy}
}
