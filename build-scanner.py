import json,zipfile
from pathlib import Path
p=Path(__file__).resolve().parent
m=json.loads((p/'manifest.json').read_text())
code='(()=>{\n'+(p/'engine.js').read_text().replace('export ','')+'\n'+(p/'widget.js').read_text()
(p/'corner.js').write_text(code+"""
if(typeof chrome!=='undefined' && chrome.runtime?.id){
 globalThis.finePrintCorner?.destroy()
 globalThis.finePrintCorner=mount(document.documentElement)
}else window.previewFinePrint=mount
})()
""")
with zipfile.ZipFile(p/'Fine-Print.zip','w',zipfile.ZIP_DEFLATED) as z:
 for name in ['engine.js','corner.js','style.css','manifest.json','popup.html','popup.js','privacy.html',*m['icons'].values()]:
  b=(p/name).read_bytes()
  if name=='popup.js': b=b.split(b'}else{\n scan.hidden=true')[0]+b'}\n'
  if name=='popup.html': b=b.split(b'<section id="demo"')[0]+b.split(b'</section>')[-1]
  z.writestr(name,b)
