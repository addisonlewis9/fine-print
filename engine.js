export const limit=300000
export function kind(s){
 if(/privacy (choices|settings|center|centre|controls|preferences)|opt.out|do not sell|manage cookies/i.test(s))return ''
 if(/\bprivacy\b|data protection|data policy/i.test(s))return 'Privacy'
 if(/\bterms\b|user agreement|conditions of use/i.test(s))return 'Terms'
 if(/cookie (policy|notice)|cookies policy/i.test(s))return 'Cookies'
 return ''
}
export function discover(links,base){
 const groups=new Map()
 for(const [text,href] of links){
  let url
  try{url=new URL(href,base)}catch{continue}
  if(!/^https?:$/.test(url.protocol)||url.username||url.password||url.href.length>1800)continue
  const tag=kind(text+' '+url.pathname.replace(/[-_/]+/g,' '))
  if(!tag||url.href.split('#')[0]===base.split('#')[0]||/logout|signout|unsubscribe|delete-account/i.test(url.pathname))continue
  const local=url.origin===new URL(base).origin
  const rank=Number(local)*4+Number(!!kind(text))*2+Number(!url.search)
  if(!groups.has(tag)||groups.get(tag).rank<rank)groups.set(tag,{tag,href:url.href,local,rank})
 }
 return [...groups.values()].filter((v,i,a)=>a.findIndex(b=>b.href===v.href)===i)
}
const info=/\b(data|information|identifiers?|details|email|location|addresses?|activity|history|records?|content|profiles?|cookies?|preferences|phone|personal|purchases?)\b/i
const risky=/\b(sell|selling|sold|sale of|rent|monetize|broker[s]?|targeted advertis\w*|cross.context|behavioral advertis\w*|personalized ads|indefinitely|forever)\b/i
const types=[
 ['Advertising partners',/advertis(?:ing|ers?|ement) (?:networks?|partners?|platforms?)|advertisers|ad networks?|ad partners?/i],
 ['Data brokers',/data brokers?/i],
 ['Analytics providers',/analytics (?:partners?|services?|providers?)|Google Analytics/i],
 ['Service providers',/service providers?|processors?|vendors?|hosting partners?|payment partners?/i],
 ['Affiliates',/affiliates?|subsidiaries|group companies/i],
 ['Authorities',/law enforcement|government agenc|public authorities/i],
 ['Other third parties',/third.parties|third.party partners/i]
]
const topics=[
 ['Data sharing',/\b(shar(?:e[ds]?|ing)|disclos\w+|sold|sell\w*|sale of|transfer\w*|provid\w+ .{0,75} to|receiv\w+|send\w*|rent)\b/i],
 ['Tracking & ads',/cookies?|pixels?|track(?:ers?|ing)|targeted ads|advertising|profiling|fingerprint/i],
 ['Sensitive data',/precise location|geolocation|biometric|health (data|information)|medical records|financial information|genetic data|contacts list/i],
 ['Storage & retention',/retain\w*|retention|store[ds]?|kept|keep|servers? in|outside (?:of )?your country|international transfer/i],
 ['AI training',/train\w* .{0,50}(?:models?|machine learning|artificial intelligence|AI\b)|improve our models/i],
 ['Your choices',/opt.out|withdraw .{0,20}consent|request .{0,40}delet|right to (?:access|delete|object)|disable cookies|manage .{0,20}preferences/i],
 ['Terms to review',/arbitration|class.action|automatically renew|automatic renewal|perpetual.{0,50}licen[sc]e/i]
]
export function analyze(docs){
 const hits=[],seen=new Set()
 for(const doc of docs){
 const lines=doc.text.slice(0,limit).replace(/[ \t]+/g,' ').split(/\n+|(?<=[.!?])\s+(?=[A-Z])|;\s+|,?\s+(?:but|however)\s+/)
 for(let raw of lines){
  const quote=raw.trim()
  if(quote.length<14||seen.has(quote))continue
  seen.add(quote)
  const recipients=types.filter(([,r])=>r.test(quote)).map(([n])=>n)
  const negative=/\b(?:never|not|no longer|don't|doesn't|cannot|do not|does not|won’t|don’t|prohibit\w*)\b/i.test(quote)
  const qualified=/\b(?:unless|except|without|only if|subject to|consent|opt.out|other than|and (?:we )?(?:may|do|share|sell))\b/i.test(quote)
  for(const [label,pattern] of topics){
   if(!pattern.test(quote))continue
   if(label==='Data sharing'&&!info.test(quote)&&!recipients.length)continue
   const transfer=label==='Data sharing'
   const caution=risky.test(quote)||label==='Sensitive data'||label==='AI training'||(transfer&&recipients.some(n=>/Advertising|brokers/.test(n)))
   const flag=label==='Your choices'?'Choice':negative&&!qualified?'Denial':negative||qualified?'Conditional':caution?'Caution':'Review'
   hits.push({label,quote,flag,recipients:transfer?recipients:[],doc})
  }
 }
 }
 const flagged=hits.some(h=>h.flag==='Caution')
 const sharing=hits.filter(h=>h.label==='Data sharing'&&h.flag!=='Denial')
 const names=[...new Set(sharing.flatMap(h=>h.recipients))]
 const privacy=docs.some(d=>d.tag==='Privacy')
 const title=flagged?'Pause before sharing':!privacy||!hits.length?'Too little evidence':'Review before agreeing'
 const advice=flagged?'Check the highlighted terms before sharing sensitive details. Decline optional tracking if you’re uncomfortable.':!privacy||!hits.length?'Find the complete privacy notice before deciding whether to share personal information.':'Check the stated uses and exceptions. Limit what you provide to what the service needs.'
 return {title,advice,names,hits,flagged}
}
