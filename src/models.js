/* MDL — chargement de modèles GLB (GLTFLoader officiel three r160) + instanciation.
   MDL.ready : Promise résolue quand tous les GLB intégrés sont décodés (progressif, non bloquant).
   MDL.parts(name) -> [{geo,mat}] (matrices appliquées, géométrie fusionnée par matériau)
   MDL.group(name,scale) -> THREE.Group cloné (pour aperçu/tests)
   MDL.instances(name,list,{shadow}) -> THREE.Group d'InstancedMesh (list=[{x,y,z,r,s}]) découpé en cellules de 24 pour le frustum culling. */
const MDL=(function(){
  const M={ok:false,err:null,db:{},n:0,tris:0,loading:false}; let ldr=null;
  const b64=s=>{ const bin=atob(s), u=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i); return u.buffer; };
  /* décodage : 'gz:'+base64 (gzip, DecompressionStream) ou base64 brut */
  const dec=async s=>{ if(s.startsWith('gz:')){ if(typeof DecompressionStream==='undefined') throw new Error('DecompressionStream absent'); const u=new Uint8Array(b64(s.slice(3))); const r=new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))); return await r.arrayBuffer(); } return b64(s); };
  function flat(root){ root.updateMatrixWorld(true); const by=new Map();
    root.traverse(o=>{ if(!o.isMesh||!o.geometry) return; const g=o.geometry.clone(); g.applyMatrix4(o.matrixWorld); const m=o.material; if(!by.has(m)) by.set(m,[]); by.get(m).push(g); });
    const out=[]; for(const [mat,gs] of by){ let geo=gs[0]; if(gs.length>1){ for(const g of gs){ for(const k of Object.keys(g.attributes)) if(!['position','normal','uv'].includes(k)) g.deleteAttribute(k); } try{ geo=THREE.BufferGeometryUtils?THREE.BufferGeometryUtils.mergeGeometries(gs,false):gs[0]; }catch(e){ geo=gs[0]; } }
      geo.computeBoundingSphere(); if(mat.map) mat.map.anisotropy=4; out.push({geo,mat}); M.tris+=(geo.index?geo.index.count:geo.attributes.position.count)/3|0; }
    return out; }
  M.load=function(names){ if(M.loading) return M.ready; M.loading=true;
    if(typeof GLTFLoader==='undefined'||typeof GLB_DATA==='undefined'){ M.err='GLTFLoader/données absents'; M.ready=Promise.resolve(M); return M.ready; }
    ldr=new GLTFLoader(); if(typeof GLB_TEX!=='undefined') ldr.manager.setURLModifier(u=>{ for(const k in GLB_TEX) if(u.endsWith(k)) return GLB_TEX[k]; return u; }); const keys=names||Object.keys(GLB_DATA);
    M.ready=Promise.all(keys.map(k=>new Promise(res=>{ const fail=e=>{ M.err=(M.err||'')+k+': '+(e&&e.message||e)+' '; res(); };
      try{ dec(GLB_DATA[k]).then(buf=>ldr.parse(buf,'',gl=>{ const bb=new THREE.Box3().setFromObject(gl.scene); M.db[k]={scene:gl.scene,parts:flat(gl.scene),h:Math.max(.001,bb.max.y-bb.min.y),y0:bb.min.y}; if(/^(common_tree|pine_tree|bush|dead_tree|palm|tree_stump)/.test(k)&&!/snow/.test(k)) for(const pt of M.db[k].parts) if(pt.mat.color) pt.mat.color.multiplyScalar(2.1); else if(/snow/.test(k)) for(const pt of M.db[k].parts) if(pt.mat.color&&pt.mat.color.g<.5) pt.mat.color.multiplyScalar(1.7); M.n++; res(); },fail)).catch(fail); }catch(e){ fail(e); } }))).then(()=>{ M.ok=M.n>0; return M; });
    return M.ready; };
  M.parts=n=>M.db[n]?M.db[n].parts:null;
  M.group=function(n,s){ const d=M.db[n]; if(!d) return null; const g=d.scene.clone(true); if(s) g.scale.setScalar(s); return g; };
  M.instances=function(n,list,o){ o=o||{}; const d=M.db[n]; const G=new THREE.Group(); if(!d||!list.length) return G; const cells=new Map();
    for(const it of list){ const k=(it.x/24|0)+','+(it.z/24|0); (cells.get(k)||cells.set(k,[]).get(k)).push(it); }
    const m4=new THREE.Matrix4(), q=new THREE.Quaternion(), s3=new THREE.Vector3(), p3=new THREE.Vector3(), up=new THREE.Vector3(0,1,0);
    for(const arr of cells.values()) for(const part of d.parts){ const im=new THREE.InstancedMesh(part.geo,part.mat,arr.length);
      arr.forEach((it,i)=>{ q.setFromAxisAngle(up,it.r||0); const sc=it.s||1; s3.set(sc,sc,sc); p3.set(it.x,it.y||0,it.z); m4.compose(p3,q,s3); im.setMatrixAt(i,m4); });
      im.instanceMatrix.needsUpdate=true; im.castShadow=o.shadow!==false; im.receiveShadow=true; im.computeBoundingSphere(); G.add(im); }
    return G; };
  return M; })();
