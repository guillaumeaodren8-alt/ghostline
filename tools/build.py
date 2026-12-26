import json, shutil, os, re, sys
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC=ROOT+'/src'; os.chdir(SRC)
B=SRC+'/brand/'; OUT=ROOT
for f,t in [('icon-192.png','icon-192.png'),('icon-512.png','icon-512.png'),('icon-maskable-512.png','icon-maskable-512.png'),('apple-touch-icon.png','apple-touch-icon.png'),('favicon-32.png','favicon-32.png'),('wordmark.svg','wordmark.svg'),('icon-512.svg','icon.svg')]:
    shutil.copy(B+f,OUT+'/'+t)
man={"name":"GHOSTLINE — FPS tactique","short_name":"GHOSTLINE","description":"FPS tactique 3D : Deathmatch, 5v5 et Battle Royale jusqu'à 100 joueurs. Jouable hors ligne.","id":"/","start_url":"./","scope":"./","display":"fullscreen","display_override":["fullscreen","standalone"],"orientation":"landscape","background_color":"#07090d","theme_color":"#07090d","lang":"fr","categories":["games"],
 "icons":[{"src":"icon-192.png","sizes":"192x192","type":"image/png","purpose":"any"},{"src":"icon-512.png","sizes":"512x512","type":"image/png","purpose":"any"},{"src":"icon-maskable-512.png","sizes":"512x512","type":"image/png","purpose":"maskable"},{"src":"icon.svg","sizes":"any","type":"image/svg+xml","purpose":"any"}]}
json.dump(man,open(OUT+'/manifest.json','w'),ensure_ascii=False)
order=['pbrdata.js','weapons.js','audio.js','config.js','maps.js','brmap.js','graphics.js','gltf.js','naturedata.js','models.js','graphics3d.js','player.js','enemies.js','modes.js','net.js','brgroup.js','nexus.js','citadelle.js','online-config.js','account.js','party.js','touch.js','install.js','loader.js','padcursor.js','lobby.js','main.js']
h=open('index.html').read(); css=open('style.css').read()
import re; vp=re.search(r'<meta name="viewport"[^>]*>',h).group(0); head=h[:h.index('<link')]+vp+'\n'; body=h[h.index('</head>')+7:h.index('<script src')]
h=(head+'<style>\n'+css+'</style>\n</head>'+body+'<script>\n'+open('three.min.js').read()+'\n</script>\n<script>\n'+'\n'.join(open(n).read() for n in order)+'\n</script>\n</body>\n</html>\n')

inj='<link rel="manifest" href="manifest.json"><link rel="icon" type="image/png" sizes="32x32" href="favicon-32.png"><link rel="icon" type="image/svg+xml" href="icon.svg"><link rel="apple-touch-icon" href="apple-touch-icon.png"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="GHOSTLINE"><meta name="application-name" content="GHOSTLINE"><meta name="theme-color" content="#07090d"><meta name="description" content="GHOSTLINE — FPS tactique 3D, Battle Royale jusqu\'à 100 joueurs, jouable hors ligne.">'
reg='<script>if("serviceWorker"in navigator&&location.protocol.startsWith("http"))addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}));</script>'
assert '</title>' in h and '</body>' in h
h=h.replace('</title>','</title>'+inj,1).replace('</body>',reg+'</body>',1)
open(OUT+'/index.html','w').write(h)
sw="""const C='ghostline-v2',A=['./','index.html','manifest.json','icon-192.png','icon-512.png','icon-maskable-512.png','apple-touch-icon.png','favicon-32.png','icon.svg'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(A)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{const r=e.request; if(r.method!=='GET'||!r.url.startsWith(self.location.origin)) return;
 e.respondWith(fetch(r).then(res=>{ if(res&&res.ok){ const cp=res.clone(); caches.open(C).then(c=>c.put(r,cp)); } return res; }).catch(()=>caches.match(r).then(m=>m||caches.match('index.html'))));});
"""
open(OUT+'/sw.js','w').write(sw)
open(OUT+'/_headers','w').write("/*\n  X-Content-Type-Options: nosniff\n/sw.js\n  Cache-Control: no-cache\n/index.html\n  Cache-Control: no-cache\n")
open(OUT+'/vercel.json','w').write(json.dumps({"headers":[{"source":"/sw.js","headers":[{"key":"Cache-Control","value":"no-cache"}]},{"source":"/index.html","headers":[{"key":"Cache-Control","value":"no-cache"}]}]}))
print(os.listdir(OUT), os.path.getsize(OUT+'/index.html'))
