# GHOSTLINE — client
- `src/` : code source (JS classique, Three.js r160, GLTFLoader r160, Canvas2D de secours), `tools/build.py` : assemble `index.html` autonome + PWA.
- Publication : pousser des modifications dans `src/` → GitHub Actions (`build-client`) construit, vérifie (`tools/check_build.py`) et commit `index.html` → Render (site statique `ghostline`) redéploie.
- Build local : `python tools/build.py && python tools/check_build.py`

## Crédits des ressources
- Arbres, buissons, pins : « low poly nature pack » de flo-bit (CC0) — https://github.com/flo-bit/low-poly-asset-packs
- Textures PBR : Poly Haven (CC0)
- Three.js r160 + GLTFLoader (MIT)
