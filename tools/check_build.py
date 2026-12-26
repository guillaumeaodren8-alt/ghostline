"""Vérifie le build : taille, marqueurs de fonctionnalités, scripts inline syntaxiquement valides (node --check)."""
import os, re, subprocess, sys, tempfile
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
h=open(ROOT+'/index.html',encoding='utf8').read(); err=[]
if not (1_000_000 < len(h) < 12_000_000): err.append('taille inattendue: %d'%len(h))
for k in ['updateSpots','spVis' if False else 'SPOT','GLTFLoader','MDL','BRG','decorPass','envSetup','pbrAuto','manifest.json','name="viewport"']:
    if k not in h: err.append('marqueur absent: '+k)
if h.count('<script')!=h.count('</script>'): err.append('balises script déséquilibrées')
for f in ['sw.js','manifest.json','icon-192.png','icon-512.png']:
    if not os.path.exists(ROOT+'/'+f): err.append('fichier manquant: '+f)
for i,m in enumerate(re.finditer(r'<script(?![^>]*src)[^>]*>(.*?)</script>',h,re.S)):
    p=tempfile.mktemp(suffix='.js'); open(p,'w',encoding='utf8').write(m.group(1))
    r=subprocess.run(['node','--check',p],capture_output=True,text=True)
    if r.returncode: err.append('script %d invalide: %s'%(i,r.stderr[:300]))
    os.remove(p)
if err: print('ÉCHEC DU BUILD :\n- '+'\n- '.join(err)); sys.exit(1)
print('Build OK (%d octets)'%len(h))
