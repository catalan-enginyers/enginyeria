/* =====================================================================
   MODELO 3D DE LA PRESA (lo usa descarga-presas.html)
   Lee el estado S y los resultados R de la página. Dos aspectos:
   - técnico: presa traslúcida, se ven los conductos y las líneas de corriente
   - realista: materiales, sombras, reflejos, espuma y agua en movimiento
   Ejes: X a lo largo de la coronación, Y altura, Z hacia aguas arriba. Metros.
   ===================================================================== */
const presa3d = (() => {
  const caja = $('sim'), capa = $('sim-rotulos'), g2 = 2*G;
  const V = (x,y,z) => new THREE.Vector3(x,y,z), lim = (x,a,b) => Math.min(b,Math.max(a,x));
  const suave = t => { t = lim(t,0,1); return t*t*(3-2*t); };
  const VISTAS = {abajo:[.42,.36], arriba:[Math.PI-.5,.42]};
  let ren, cam, esc, grupo, d = null, rot = [], lineas = [], trazos, puntas, espuma, tex = null, luz = {};
  let [az,el] = VISTAS.abajo, zoom = 1, tiempo = 0, previo = 0, visible = true, pedido = 0, espera = 0;
  let marcha = !matchMedia('(prefers-reduced-motion: reduce)').matches, real = false;
  const ver = {lineas:true, cotas:innerWidth>=760}; // en el móvil los rótulos taparían el modelo
  document.querySelector('[data-ver=cotas]').checked = ver.cotas;
  const ESCALA = [[0x2b,0x0a,0x8c],[0x7e,0x03,0xa8],[0xcc,0x35,0x6b],[0xf0,0x6a,0x2a],[0xff,0xb0,0x1f]];
  const color = v => { const a = lim(v/d.vMax,0,.9999)*(ESCALA.length-1), i = Math.floor(a); return ESCALA[i].map((c,k) => (c+(ESCALA[i+1][k]-c)*(a-i))/255); };
  const serie = x => { const e = Math.pow(10,Math.floor(Math.log10(x))), r = x/e; return (r<1.5?1:r<3.5?2:r<7.5?5:10)*e; };
  // Azar repetible y ruido suave para el terreno
  const azar = n => { const s = Math.sin(n*127.1+311.7)*43758.5453; return s-Math.floor(s); };
  const ruido = (x,y) => { const i = Math.floor(x), j = Math.floor(y), u = suave(x-i), v = suave(y-j), h = (a,b) => azar(a*57.3+b*113.7); return (h(i,j)*(1-u)+h(i+1,j)*u)*(1-v)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*v; };

  /* ---------- Escena ---------- */
  function iniciar(){
    if (ren !== undefined) return !!ren;
    try { ren = new THREE.WebGLRenderer({antialias:true, alpha:true, preserveDrawingBuffer:true}); }
    catch(e){ ren = null; $('sim-aviso').hidden = false; caja.hidden = true; return false; }
    ren.shadowMap.type = THREE.PCFSoftShadowMap; ren.shadowMap.autoUpdate = false; ren.outputEncoding = THREE.sRGBEncoding;
    caja.prepend(ren.domElement);
    esc = new THREE.Scene(); cam = new THREE.PerspectiveCamera(30,2,1,10000);
    luz.cielo = new THREE.HemisphereLight(0xffffff,0x9aa7b5,.85); luz.sol = new THREE.DirectionalLight(0xffffff,.45);
    esc.add(luz.cielo, luz.sol, luz.sol.target);
    new ResizeObserver(medir).observe(caja);
    new IntersectionObserver(e => { visible = e[0].isIntersecting; pedir(); }).observe(caja);
    document.addEventListener('visibilitychange', pedir);
    let arr = null;
    const girar = (dx,dy) => { az -= dx; el = lim(el+dy,.04,1.5); pedir(); };
    caja.addEventListener('pointerdown', e => { if (e.button) return; arr = [e.clientX,e.clientY]; caja.setPointerCapture(e.pointerId); });
    caja.addEventListener('pointermove', e => { if (!arr) return; girar((e.clientX-arr[0])*.007,(e.clientY-arr[1])*.007); arr = [e.clientX,e.clientY]; });
    ['pointerup','pointercancel'].forEach(k => caja.addEventListener(k, () => arr = null));
    caja.addEventListener('keydown', e => { const k = {ArrowLeft:[-.1,0],ArrowRight:[.1,0],ArrowUp:[0,.1],ArrowDown:[0,-.1]}[e.key]; if (k){ e.preventDefault(); girar(...k); } });
    const acercar = k => { zoom = lim(zoom*k,.6,8); pedir(); };
    $('sim-mas').onclick = () => acercar(1.3); $('sim-menos').onclick = () => acercar(1/1.3);
    document.querySelectorAll('[data-vista]').forEach(b => b.onclick = () => { [az,el] = VISTAS[b.dataset.vista]; zoom = 1; pedir(); });
    $('sim-marcha').onclick = () => { marcha = !marcha; previo = 0; textos(); pedir(); };
    $('sim-real').onclick = () => { real = !real; textos(); construir(); };
    document.querySelectorAll('[data-ver]').forEach(c => c.onchange = () => { ver[c.dataset.ver] = c.checked; aplicarVer(); pedir(); });
    window.addEventListener('beforeprint', () => { capa.hidden = false; ver.cotas = true; if (espera){ clearTimeout(espera); espera = 0; construir(); } pintar(); });
    window.addEventListener('afterprint', () => { ver.cotas = document.querySelector('[data-ver=cotas]').checked; aplicarVer(); pedir(); });
    return true;
  }
  function textos(){
    $('sim-marcha').textContent = marcha ? 'Pausar' : 'Reanudar';
    $('sim-real').textContent = real ? 'Quitar realismo' : 'Activar realismo';
    $('sim-real').setAttribute('aria-pressed', real); $('sim-real').classList.toggle('pri', !real);
  }
  function medir(){
    const w = caja.clientWidth, h = caja.clientHeight; if (!w || !h) return;
    ren.setPixelRatio(Math.min(2,devicePixelRatio||1)); ren.setSize(w,h,false);
    cam.aspect = w/h; cam.updateProjectionMatrix(); pintar();
  }

  /* ---------- Texturas del modo realista (se dibujan una vez) ---------- */
  function texturas(){
    if (tex) return tex;
    const lienzo = (w,h,fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'),w,h); return c; };
    const T = (c,col=true) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (col) t.encoding = THREE.sRGBEncoding; return t; };
    const grano = (x,w,h,base,amp,n=1) => { let z = 12345; const al = () => { z = (z*1664525+1013904223)>>>0; return z/4294967296; }; const im = x.createImageData(w,h); for (let i=0;i<w*h;i++){ const r = (al()-.5)*amp; for (let k=0;k<3;k++) im.data[i*4+k] = base[k]+r*n; im.data[i*4+3] = 255; } x.putImageData(im,0,0); };
    const manchas = (x,w,h,n,cols,r0,r1,a) => { for (let i=0;i<n;i++){ const X = azar(i*3.1)*w, Y = azar(i*5.7)*h, r = r0+azar(i*7.3)*(r1-r0); x.fillStyle = cols[i%cols.length]; x.globalAlpha = a; for (const dx of [-w,0,w]) for (const dy of [-h,0,h]){ x.beginPath(); x.ellipse(X+dx,Y+dy,r,r*(.6+.4*azar(i)),azar(i*2)*3,0,7); x.fill(); } } x.globalAlpha = 1; };
    tex = {};
    // Hormigón: juntas de bloque y tongadas (15 × 15 m)
    tex.hormigon = T(lienzo(512,512,(x,w,h) => { grano(x,w,h,[176,174,168],16); manchas(x,w,h,70,['#8f8c84','#c9c7c0'],12,60,.07);
      x.strokeStyle = '#6f6d67'; x.globalAlpha = .65; x.lineWidth = 2; for (let k=0;k<6;k++){ x.beginPath(); x.moveTo(0,k*h/6+1); x.lineTo(w,k*h/6+1); x.stroke(); } x.lineWidth = 3; x.beginPath(); x.moveTo(1,0); x.lineTo(1,h); x.stroke();
      for (let i=0;i<26;i++){ const X = azar(i*9)*w, Y = Math.floor(azar(i*4)*6)*h/6, g = x.createLinearGradient(0,Y,0,Y+h/5); g.addColorStop(0,'#55524a'); g.addColorStop(1,'#55524a00'); x.fillStyle = g; x.globalAlpha = .16; x.fillRect(X,Y,3+azar(i)*8,h/5); } }));
    tex.escollera = T(lienzo(512,512,(x,w,h) => { x.fillStyle = '#7c766b'; x.fillRect(0,0,w,h); manchas(x,w,h,900,['#a39c8e','#8d8679','#b7b0a2','#6d675c','#97907f'],6,15,.95); }));
    tex.tierra = T(lienzo(512,512,(x,w,h) => { grano(x,w,h,[118,132,74],30); manchas(x,w,h,300,['#8a9a55','#6a7a40','#a39a62'],8,34,.16); }));
    tex.suelo = T(lienzo(512,512,(x,w,h) => { grano(x,w,h,[232,232,226],34); manchas(x,w,h,420,['#ffffff','#b9b7aa','#d5d3c6'],5,30,.2); }));
    tex.espuma = T(lienzo(256,512,(x,w,h) => { x.fillStyle = '#d9ecf5'; x.fillRect(0,0,w,h); for (let i=0;i<420;i++){ const X = azar(i*3)*w, Y = azar(i*5)*h, l = 30+azar(i*7)*130; x.strokeStyle = i%3 ? '#ffffff' : '#9cc7dd'; x.globalAlpha = .5; x.lineWidth = 1+azar(i)*3.5; for (const dy of [0,-h]){ x.beginPath(); x.moveTo(X,Y+dy); x.lineTo(X+(azar(i*2)-.5)*8,Y+dy+l); x.stroke(); } } }));
    tex.gota = T(lienzo(64,64,(x) => { const g = x.createRadialGradient(32,32,0,32,32,32); g.addColorStop(0,'#ffffffd0'); g.addColorStop(.4,'#ffffff60'); g.addColorStop(1,'#ffffff00'); x.fillStyle = g; x.fillRect(0,0,64,64); }));
    // Ondas: normal de una suma de senos periódica
    tex.ondas = T(lienzo(256,256,(x,w,h) => { const im = x.createImageData(w,h), on = []; for (let i=0;i<22;i++) on.push([Math.round((azar(i)-.5)*18),Math.round((azar(i+50)-.5)*18),azar(i+90)*6.28]);
      for (let j=0;j<h;j++) for (let i=0;i<w;i++){ let a = 0, b = 0; for (const [p,q,f0] of on){ const c = Math.cos(6.2832*(p*i/w+q*j/h)+f0)/Math.sqrt(p*p+q*q+1); a += c*p; b += c*q; } const n = Math.hypot(a*.06,b*.06,1), k = (j*w+i)*4; im.data[k] = 127.5*(1-a*.06/n); im.data[k+1] = 127.5*(1-b*.06/n); im.data[k+2] = 127.5*(1+1/n); im.data[k+3] = 255; } x.putImageData(im,0,0); }),false);
    // Cielo (proyección equirrectangular): fondo y reflejos
    const cielo = new THREE.CanvasTexture(lienzo(1024,512,(x,w,h) => { const g = x.createLinearGradient(0,0,0,h); [[0,'#3f7fc4'],[.3,'#86b5e0'],[.48,'#d6e6f2'],[.5,'#dfe6e6'],[.56,'#b9c0b4'],[1,'#8d9484']].forEach(([a,c]) => g.addColorStop(a,c)); x.fillStyle = g; x.fillRect(0,0,w,h);
      for (let i=0;i<120;i++){ const c = Math.floor(i/10), X = azar(c*3.3)*w+(azar(i*1.7)-.5)*150, Y = h*(.2+azar(c*7.1)*.2)+(azar(i*2.9)-.5)*24, r = 14+azar(i*4.1)*34; for (const dx of [-w,0,w]){ const q = x.createRadialGradient(X+dx,Y,0,X+dx,Y,r); q.addColorStop(0,'#ffffff60'); q.addColorStop(1,'#ffffff00'); x.fillStyle = q; x.fillRect(X+dx-r,Y-r,2*r,2*r); } } }));
    cielo.encoding = THREE.sRGBEncoding; cielo.mapping = THREE.EquirectangularReflectionMapping; tex.cielo = cielo;
    const pm = new THREE.PMREMGenerator(ren); tex.entorno = pm.fromEquirectangular(cielo).texture; pm.dispose();
    return tex;
  }
  function materiales(mat){
    const B = o => new THREE.MeshBasicMaterial(o), L = o => new THREE.MeshLambertMaterial(o), D2 = THREE.DoubleSide;
    const m = {linea:new THREE.LineBasicMaterial({vertexColors:true, transparent:true, opacity:real?.55:.75, depthTest:!real}), trazo:B({color:0xffffff, transparent:real, opacity:real?.85:1, depthTest:!real}), cota:new THREE.LineBasicMaterial({color:0x1d2733, depthTest:false}), borde:new THREE.LineBasicMaterial({color:0x4a5663, transparent:true, opacity:real?0:.9})};
    if (!real) return Object.assign(m,{
      cuerpo:L({color:mat?0xcdb98f:0xa9b5c1, transparent:true, opacity:.42, side:D2, depthWrite:false}), vert:L({color:0x9aa7b4, transparent:true, opacity:.55, side:D2, depthWrite:false}), pila:L({color:0x5b6979, side:D2}),
      suelo:L({color:0xe0d6c0, side:D2}), losa:L({color:0xc3ccd6, side:D2}), comp:L({color:0x0b7a75, side:D2}), valv:L({color:0x3d4b5c}),
      agua:B({color:0x3d9be0, transparent:true, opacity:.3, depthWrite:false, side:D2}), rio:B({color:0x3d9be0, transparent:true, opacity:.35, depthWrite:false, side:D2}), chorro:B({color:0x3d9be0, transparent:true, opacity:.42, depthWrite:false, side:D2}),
      fondo:L({color:0xb4540a, transparent:true, opacity:.6}), inter:L({color:0x6b3fa0, transparent:true, opacity:.6}), apag:L({color:0x8d99a6, transparent:true, opacity:.5}) });
    const t = texturas(), E = o => { const q = new THREE.MeshStandardMaterial({envMap:t.entorno, envMapIntensity:.5, side:D2, roughness:.95, ...o}); if (o.color!==undefined) q.color.convertSRGBToLinear(); return q; };
    const mapaC = {tierras:t.tierra, nucleo:t.escollera, pantalla:t.escollera}[S.presa.tipo]||t.hormigon;
    const agua = E({color:0x1c5468, roughness:.1, envMapIntensity:.75, normalMap:t.ondas, normalScale:new THREE.Vector2(.13,.13), transparent:true, opacity:.9});
    return Object.assign(m,{ cuerpo:E({map:mapaC, color:mat?0xffffff:0xaeaca5}), vert:E({map:t.hormigon, color:0xa19f98}), pila:E({map:t.hormigon, color:0xb0aea6}), losa:E({map:t.hormigon, color:0xb0aea6}), suelo:E({map:t.suelo, vertexColors:true, roughness:1, envMapIntensity:.35}),
      comp:E({color:0x2f5d62, metalness:.5, roughness:.5}), valv:E({color:0x39434d, metalness:.6, roughness:.45}), agua, rio:E({color:0x2c626d, roughness:.15, envMapIntensity:.7, normalMap:t.ondas, normalScale:new THREE.Vector2(.3,.3), transparent:true, opacity:.9}),
      chorro:E({map:t.espuma, roughness:.35, envMapIntensity:.8, transparent:true, opacity:.93}), fondo:E({color:0x39434d, metalness:.5}), inter:E({color:0x39434d, metalness:.5}), apag:E({color:0x39434d, metalness:.5}),
      tronco:E({color:0x5b4630}), copa:E({color:0x3e5f34}) });
  }

  /* ---------- Construcción ---------- */
  function construir(){
    espera = 0; if (!iniciar() || !R) return;
    const p = S.presa, H = p.H, L = p.L, info = PRESAS[p.tipo], arco = info.arco, Rr = Math.max(p.R,L/2.9), NE = S.NE, lb = Math.min(p.Lb,L);
    const M = (x,y) => { if (!arco) return [x,y]; const t = (x-L/2)/Rr, q = Math.max(Rr-y,Rr*.05); return [L/2+q*Math.sin(t), Rr-q*Math.cos(t)]; };
    const W = (x,y,h) => V(x-L/2,h,-y), D = (x,y,h) => { const q = M(x,y); return W(q[0],q[1],h); };
    const e0 = M(0,0), e1 = M(L,0), xDe = w => w<e0[0] ? w-e0[0] : w>e1[0] ? L+w-e1[0] : arco ? L/2+Rr*Math.asin(lim((w-L/2)/Rr,-1,1)) : w;
    const sube = q => H+.28*H*(1-Math.exp(-q/(.4*H))), natural = w => { const x = xDe(w); return x<0 ? sube(-x) : x>L ? sube(x-L) : suelo(x); };
    if (grupo){ esc.remove(grupo); grupo.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => m.dispose()); }); }
    grupo = new THREE.Group(); esc.add(grupo); rot = []; lineas = []; espuma = null;
    const mt = materiales(info.mat), nivRio = Math.max(S.NA, R.Q>0 ? .012*H : 0);
    const impactos = [];

    // Alcance de los chorros y extensión del modelo
    const chorros = [];
    for (const g of ['fondo','inter']) S[g].forEach((q,i) => { const r = R[g][i], V0 = Math.max(q.disp==='toma'?r.V:r.Vs,.5), y0 = xAba(p,q.ho), zf = Math.max(nivRio,0), cae = Math.max(q.ho-zf,0), tv = Math.sqrt(2*cae/G); chorros.push({g,i,q,r,V0,y0,zf,tv,yf:y0+V0*tv}); });
    const pieC = xAba(p,0), cabC = xArr(p,0), activos = chorros.filter(c => c.r.Q>0);
    const ext = Math.max(.16*L,.5*H), estY = Math.max(M(0,p.c)[1],M(L,p.c)[1]);
    const EX = []; let gi = 0, gd = 0;
    S.ali.forEach((a,i) => { if (a.ubic==='presa') return; const w = R.ali[i].W, izq = a.ubic==='izq'; let xc; if (izq){ xc = e0[0]-gi-a.gap-w/2; gi += a.gap+w; } else { xc = e1[0]+gd+a.gap+w/2; gd += a.gap+w; } EX.push({a,i,r:R.ali[i],w,xc,izq,y0:estY-p.c*.5}); });
    const alcance = Math.min(Math.max(pieC,...activos.map(c => c.yf)), pieC+2.5*H);
    const yMin = Math.min(cabC,0)-Math.max(.3*L,1.1*H), yMax = Math.max(alcance+ext*.8, pieC+ext*1.3, EX.length?estY+ext*1.8:0);
    const mar = Math.max(.07*L,.28*H), xMin = e0[0]-gi-mar, xMax = e1[0]+gd+mar;

    // Trazado de la rápida de cada aliviadero exento
    EX.forEach(e => { const {a,xc} = e, Hd = a.perfil==='creager'?a.Hd:0; e.x0 = e.y0+XCR*Hd; e.zf = a.zc-Math.max(a.P,.3); e.perf = perfilVert(a,e.x0,1,e.zf); e.ys = e.perf[e.perf.length-1][0];
      const sg = e.izq?1:-1, xE = L/2-sg*lb*.2, yE = yMax-ext*.12, yR = Math.max(pieC+ext*.15,e.ys+ext*.6), wf = Math.min(e.w*.7,Math.max(lb*.25,3)); e.eje = [];
      for (let k=0;k<=44;k++){ const t = k/44, q = 1-t; e.eje.push({x:q*q*xc+2*q*t*xc+t*t*xE, y:q*q*e.ys+2*q*t*yR+t*t*yE, w:e.w+(wf-e.w)*Math.min(t*1.6,1)}); }
      let s = 0; e.eje.forEach((q,k) => { if (k) s += Math.hypot(q.x-e.eje[k-1].x,q.y-e.eje[k-1].y); q.s = s; }); const zs = Math.min(nivRio+.01*H,e.zf); e.eje.forEach(q => q.z = e.zf+(zs-e.zf)*q.s/s);
      e.eje.forEach((q,k) => { const u = e.eje[Math.max(k-1,0)], v = e.eje[Math.min(k+1,44)], n = Math.hypot(v.x-u.x,v.y-u.y)||1; q.nx = (v.y-u.y)/n; q.ny = -(v.x-u.x)/n; }); });

    // Terreno
    const nx = 150, ny = 130, pos = [], col = [], uv = [], idx = [], celda = Math.max((xMax-xMin)/nx,(yMax-yMin)/ny);
    const cota = (w,y) => {
      let h = natural(w);
      if (real){ const lej = suave((Math.max(cabC-y,y-pieC,0))/(.5*H))*suave((h-.02*H)/(.3*H)); h += lej*H*.16*(ruido(w/(.55*H),y/(.55*H))-.5+.4*(ruido(w/(.17*H),y/(.17*H)+9)-.5)); }
      for (const e of EX){
        if (y < e.ys+celda){ const q = Math.max(Math.abs(w-e.xc)-e.w/2-celda,0); h = Math.min(h,e.zf-.04*H+1.3*q); }
        let m = 1e9, z = 0; for (const q of e.eje){ const s = Math.hypot(w-q.x,y-q.y)-q.w/2-celda; if (s<m){ m = s; z = q.z-.02*H; } }
        if (y > e.ys-celda){ m = Math.max(m,0); h = lim(h,z-1.3*m,z+1.3*m); }
      }
      return h; };
    const HT = [], v3 = new THREE.Color(), base = -.1*H;
    for (let j=0;j<=ny;j++) for (let i=0;i<=nx;i++){ const w = xMin+(xMax-xMin)*i/nx, y = yMin+(yMax-yMin)*j/ny, h = cota(w,y); HT.push(h); const q = W(w,y,h); pos.push(q.x,q.y,q.z); uv.push(w/22,y/22); }
    for (let j=0;j<=ny;j++) for (let i=0;i<=nx;i++){ const k = j*(nx+1)+i, h = HT[k], dx = (HT[k+(i<nx?1:0)]-HT[k-(i?1:0)])/(2*(xMax-xMin)/nx), dy = (HT[k+(j<ny?nx+1:0)]-HT[k-(j?nx+1:0)])/(2*(yMax-yMin)/ny);
      const roca = suave((Math.hypot(dx,dy)-.75)/.7), n = ruido(pos[k*3]/9,pos[k*3+2]/9), seca = suave((NE+.03*H-h)/(.03*H))*(yMin+(yMax-yMin)*j/ny<pieC?1:0), lecho = suave((.05*H-h)/(.05*H));
      v3.setRGB(.33+.1*n,.42+.09*n,.2+.05*n).lerp(new THREE.Color(.5,.47,.42),Math.max(roca,seca*.8)).lerp(new THREE.Color(.55,.52,.45),lecho*.8).convertSRGBToLinear(); col.push(v3.r,v3.g,v3.b); }
    for (let j=0;j<ny;j++) for (let i=0;i<nx;i++){ const a = j*(nx+1)+i; idx.push(a,a+1,a+nx+2,a,a+nx+2,a+nx+1); }
    const malla = (P,I,m,U,C) => { const ge = new THREE.BufferGeometry(); ge.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); ge.setAttribute('uv',new THREE.Float32BufferAttribute(U||new Array(P.length/3*2).fill(0),2)); if (C) ge.setAttribute('color',new THREE.Float32BufferAttribute(C,3)); if (I) ge.setIndex(I); ge.computeVertexNormals(); const o = new THREE.Mesh(ge,m); o.castShadow = o.receiveShadow = real; grupo.add(o); return o; };
    malla(pos,idx,mt.suelo,uv,col).castShadow = false;
    // Cortes laterales de la maqueta
    const canto = (ks) => { const P = [], C = [], I = [], U = []; ks.forEach((k,n) => { P.push(pos[k*3],pos[k*3+1],pos[k*3+2], pos[k*3],base,pos[k*3+2]); C.push(...(real?[.2,.14,.085,.11,.075,.045]:[.42,.36,.28,.3,.25,.2])); U.push(n/6,HT[k]/22,n/6,base/22); if (n) I.push(2*n-2,2*n-1,2*n,2*n-1,2*n+1,2*n); }); malla(P,I,mt.suelo,U,C); };
    const fila = j => Array.from({length:nx+1},(_,i) => j*(nx+1)+i), colu = i => Array.from({length:ny+1},(_,j) => j*(nx+1)+i);
    canto(fila(0)); canto(fila(ny)); canto(colu(0)); canto(colu(nx));

    // Prisma recto o curvo de sección [y, z] entre x1 y x2
    const nArc = l => arco ? Math.max(1,Math.ceil(l/(L/48))) : 1;
    function prisma(sec,x1,x2,m,f=D,{abierta=false,tapas=true,esc:ue=15}={}){
      const n = f===D?nArc(x2-x1):1, P = [], I = [], U = [], cnt = abierta?sec.length-1:sec.length, sg = Math.sign(sec.reduce((t,a,k) => { const b = sec[(k+1)%sec.length]; return t+a[0]*b[1]-b[0]*a[1]; },0))||1; let per = 0;
      const xm = (x1+x2)/2, ej = f(xm,1,0).sub(f(xm,0,0)), va = V(0,0,0), vb = V(0,0,0), vc = V(0,0,0), tri = (a,b,c,nn) => { va.fromArray(P,a*3); vb.fromArray(P,b*3).sub(va); vc.fromArray(P,c*3).sub(va); vb.cross(vc).dot(nn)<0 ? I.push(a,c,b) : I.push(a,b,c); };
      for (let k=0;k<cnt;k++){ const a = sec[k], b = sec[(k+1)%sec.length], l = Math.hypot(b[0]-a[0],b[1]-a[1]);
        for (let i=0;i<=n;i++){ const x = x1+(x2-x1)*i/n, u = f(x,a[0],a[1]), v = f(x,b[0],b[1]), o = P.length/3; P.push(u.x,u.y,u.z,v.x,v.y,v.z); U.push(x/ue,per/ue,x/ue,(per+l)/ue); if (i){ const nn = ej.clone().multiplyScalar(sg*(b[1]-a[1])); nn.y -= sg*(b[0]-a[0]); tri(o-2,o-1,o,nn); tri(o-1,o+1,o,nn); } } per += l; }
      if (tapas&&!abierta){ const T3 = THREE.ShapeUtils.triangulateShape(sec.map(q => new THREE.Vector2(q[0],q[1])),[]); for (const x of [x1,x2]){ const o = P.length/3; sec.forEach(q => { const u = f(x,q[0],q[1]); P.push(u.x,u.y,u.z); U.push(q[0]/ue,q[1]/ue); }); const nn = f(x2,0,0).sub(f(x1,0,0)).multiplyScalar(x===x1?-1:1); T3.forEach(t => tri(o+t[0],o+t[1],o+t[2],nn)); } }
      return malla(P,I,m,U);
    }
    const linea = (pts,m,seg) => { const o = new (seg?THREE.LineSegments:THREE.Line)(new THREE.BufferGeometry().setFromPoints(pts),m); grupo.add(o); return o; };

    // Cuerpo de la presa, interrumpido en los aliviaderos
    const bz = base*.6, cuerpo = [[xArr(p,bz),bz],[0,H],[p.c,H],[xAba(p,bz),bz]];
    const enP = S.ali.map((a,i) => ({a,i,r:R.ali[i]})).filter(o => o.a.ubic==='presa').map(o => ({...o,xa:lim(o.a.x-o.r.W/2,0,L),xb:lim(o.a.x+o.r.W/2,0,L)})).sort((u,v) => u.xa-v.xa);
    const tramo = (x1,x2) => { if (x2-x1<.01) return;
      if (p.tipo==='contraf'){ const e = Math.min(p.c*.6,.1*H), n = Math.max(1,Math.round((x2-x1)/Math.max(.2*H,8))), l = (x2-x1)/n; prisma([[xArr(p,bz),bz],[0,H],[p.c,H],[p.c,H-.05*H],[e,H-.07*H],[xArr(p,bz)+e*1.5,bz]],x1,x2,mt.cuerpo); for (let k=0;k<=n;k++){ const t = Math.min(l*.28,.07*H)/2, c = x1+k*l; prisma(cuerpo.map(q => [q[0],Math.min(q[1],H*.99)]),Math.max(c-t,x1),Math.min(c+t,x2),mt.cuerpo); } }
      else prisma(cuerpo,x1,x2,mt.cuerpo,D,{esc:info.mat?45:15}); };
    let cur = 0; enP.forEach(o => { tramo(cur,Math.max(o.xa,cur)); cur = Math.max(cur,o.xb); }); tramo(cur,L);
    if (p.tipo==='pantalla'&&real) prisma([[xArr(p,bz)-.4,bz],[-.4,H]],0,L,mt.losa,D,{abierta:true});
    if (real&&info.mat) prisma([[0,H+.05],[p.c,H+.05]],0,L,mt.losa,D,{abierta:true}); // camino de coronación
    if (real) for (const y of [.15,p.c-.15]) { let c = 0; [...enP,{xa:L,xb:L}].forEach(o => { if (o.xa-c>.1) prisma([[y-.15,H],[y-.15,H+1.1],[y+.15,H+1.1],[y+.15,H]],c,o.xa,mt.losa); c = o.xb; }); }
    const xs = Array.from({length:49},(_,i) => L*i/48);
    for (const y of [0,p.c]) linea(xs.map(x => D(x,y,H)),mt.borde);
    linea(xs.map(x => D(x,xAba(p,suelo(x)),suelo(x)+.002*H)),mt.borde); linea(xs.map(x => D(x,xArr(p,suelo(x)),suelo(x)+.002*H)),mt.borde);

    // Láminas de agua del embalse y del río
    const lamina = (niv,ini,fin,m) => { const P = [], I = [], U = [], ks = Array.from({length:97},(_,i) => xMin+(xMax-xMin)*i/96); EX.forEach(e => ks.push(e.xc-e.w/2-.01,e.xc-e.w/2,e.xc+e.w/2,e.xc+e.w/2+.01)); ks.push(e0[0]-.01,e1[0]+.01); ks.sort((a,b) => a-b);
      ks.forEach((w,k) => { [ini(w),fin(w)].forEach(y => { const q = W(w,y,niv); P.push(q.x,q.y,q.z); U.push(w/70,y/70); }); if (k) I.push(2*k-2,2*k-1,2*k,2*k-1,2*k+1,2*k); }); const o = malla(P,I,m,U); o.castShadow = false; o.renderOrder = 3; return o; };
    const dentro = w => w>=e0[0]&&w<=e1[0];
    if (NE>0){
      lamina(NE,() => yMin,w => { const e = EX.find(q => Math.abs(w-q.xc)<=q.w/2); return dentro(w) ? M(xDe(w),xArr(p,Math.min(NE,H)))[1] : e&&NE>e.a.zc ? e.y0 : Math.min(M(w<0||w<e0[0]?0:L,0)[1],estY); },mt.agua);
      const P = [], I = []; for (let i=0;i<=nx;i++){ const w = xMin+(xMax-xMin)*i/nx, h = Math.min(HT[i],NE), a = W(w,yMin,h), b = W(w,yMin,NE); P.push(a.x,a.y,a.z,b.x,b.y,b.z); if (i) I.push(2*i-2,2*i-1,2*i,2*i-1,2*i+1,2*i); } const o = malla(P,I,mt.agua); o.castShadow = false; o.renderOrder = 3;
    }
    if (nivRio>0) lamina(nivRio,w => dentro(w)?M(xDe(w),xAba(p,Math.min(nivRio,H)))[1]:estY,() => yMax,mt.rio);

    // Tubo de sección variable a lo largo de una trayectoria {p, a, b} (semiejes)
    function tubo(tr,m,lado,rect){ const N = rect?4:14, P = [], I = [], U = []; let s = 0;
      tr.forEach((q,k) => { const t = tr[Math.min(k+1,tr.length-1)].p.clone().sub(tr[Math.max(k-1,0)].p).normalize(), n = new THREE.Vector3().crossVectors(t,lado).normalize(); if (k) s += q.p.distanceTo(tr[k-1].p);
        for (let j=0;j<=N;j++){ const an = 2*Math.PI*(j+(rect?.5:0))/N, e = rect?Math.SQRT2:1, v = q.p.clone().addScaledVector(lado,Math.cos(an)*q.a*e).addScaledVector(n,Math.sin(an)*q.b*e); P.push(v.x,v.y,v.z); U.push(j/N,-s/9); }
        if (k) for (let j=0;j<N;j++){ const a = (k-1)*(N+1)+j, b = a+N+1; I.push(a,a+1,b+1,a,b+1,b); } }); return malla(P,I,m,U); }

    /* Líneas de corriente: puntos con velocidad v y velocidad de animación w */
    d = {vMax:1}; const total = S.fondo.concat(S.inter).reduce((s,q) => s+q.nc,0)+S.ali.reduce((s,a) => s+luces(a).length,0), denso = total<=14;
    const nueva = pts => { if (pts.length>1) lineas.push(pts); };

    // Desagües
    chorros.forEach(({q,r,g,V0,y0,zf,tv}) => { const n = r.on.length, rect = q.forma!=='circ', hw = Math.max(r.w/2,.0016*L), hh = Math.max(r.a/2,.0016*L), yi = xArr(p,q.hi);
      r.on.forEach((on,j) => { const x = q.x+(j-(n-1)/2)*q.sep, A = D(x,yi,q.hi), B = D(x,y0,q.ho), eje = B.clone().sub(A).normalize(), lado = new THREE.Vector3().crossVectors(eje,V(0,1,0)).normalize(), flu = on&&r.Q1>0;
        tubo([{p:A,a:hw,b:hh},{p:B,a:hw,b:hh}],on?mt[g]:mt.apag,lado,rect);
        if (q.cierre!=='sin'){ const c = q.disp==='toma'?A:B, o = new THREE.Mesh(new THREE.BoxGeometry(hw*2.7,hh*2.7,Math.max(hh*.8,.4)),mt.valv); o.position.copy(c); o.lookAt(c.clone().add(eje)); o.castShadow = real; if (!(flu&&q.disp==='salida')) grupo.add(o); else { const l = Math.max(hh*1.2,.8); tubo([{p:B.clone().addScaledVector(eje,-l),a:hw*1.35,b:hh*1.35},{p:B.clone().addScaledVector(eje,l),a:hw*1.35,b:hh*1.35}],mt.valv,lado,rect).material.side = THREE.DoubleSide; } }
        if (!flu) return;
        const area = r.Q1/V0, k0 = Math.min(1,Math.sqrt(area/r.A)), tr = [], NT = 26;
        for (let k=0;k<=NT;k++){ const t = tv*k/NT, v = Math.sqrt(V0*V0+G*G*t*t), f0 = k0*Math.sqrt(V0/v)*(real?1+.5*k/NT:1); tr.push({p:D(x,y0+V0*t,q.ho-G*t*t/2),a:hw*f0,b:hh*f0,v}); }
        if (tv<.05){ tr.length = 1; tr.push({p:D(x,y0+H*.35,q.ho),a:hw*k0,b:hh*k0,v:V0*.8}); }
        const o = tubo(tr,mt.chorro,lado,false); o.renderOrder = 4; impactos.push({p:tr[tr.length-1].p,r:hw*1.6+V0*.06,v:tr[tr.length-1].v,tr});
        // Embalse: flujo hacia un sumidero en el paramento, v = Q / (2π·r²)
        const dirs = denso?[[0,-1,.05],[.62,-.75,.1],[-.62,-.75,.1],[.35,-.7,.6],[-.35,-.7,.6]]:[[0,-1,.05],[.5,-.75,.4],[-.5,-.75,.4]], sep = [[0,0],[.55,0],[-.55,0],[0,.55],[0,-.55]];
        dirs.forEach((u,k) => { const [ox,oz] = sep[k], of = P => P.clone().addScaledVector(lado,ox*hw).add(V(0,oz*hh,0)), pts = [], l = Math.hypot(...u); const rm = Math.min(.8*H,.35*L); let r0 = 0;
          for (let n=1;n<=30;n++){ const e = rm*n/30, z = q.hi+u[2]/l*e; if (z>NE-.02*H||z<suelo(lim(x+u[0]/l*e,0,L))+.01*H) break; r0 = e; } // tramo con agua libre
          if (r0>2*hw) for (let e=0;e<=12;e++){ const s = r0*Math.pow(1-e/12,1.6)+hw*.3, f1 = Math.min(1,s/(3*hw)), c = D(x+u[0]/l*s,yi+u[1]/l*s,q.hi+u[2]/l*s); pts.push({p:c.lerp(of(D(x,yi+u[1]/l*s,q.hi)),1-f1),v:Math.min(r.V,r.Q1/(2*Math.PI*s*s)),emb:1,vt:r.V}); }
          pts.push({p:of(A),v:r.V},{p:of(B),v:r.V}); tr.slice(1).forEach(c => { const f1 = c.a/hw; pts.push({p:c.p.clone().addScaledVector(lado,ox*hw*f1).add(V(0,oz*hh*f1,0)),v:c.v}); }); nueva(pts); }); }); });

    // Aliviaderos: calado de la lámina sobre el perfil
    const calados = (a,r,perf,x0) => { const q = Math.max(0,...r.vanos.map(v => v.Q/v.L)), cr = perf.filter(b => b[0]>=x0-1e-6), mx = r.regula?r.e:.78*r.H;
      return cr.map(([y,z],k) => { const u = cr[Math.max(k-1,0)], w = cr[Math.min(k+1,cr.length-1)], ag = Math.abs((w[1]-u[1])/((w[0]-u[0])||1e-6)), v = Math.sqrt(g2*Math.max(NE-z,.01))*.95; let h = Math.min(q/v*Math.min(Math.sqrt(1+ag*ag),4),mx); h += (mx-h)*Math.exp(-Math.max(y-x0,0)/(.5*r.H)); return {y,z,h,v:k<2?Math.min(v,q/mx):v}; }); };
    const compuerta = (a,r,on,x0) => { const ap = on?r.ap:0, h = a.hc; if (a.comp==='vertical') return [[x0,a.zc+ap*h],[x0,a.zc+ap*h+h]]; if (a.comp==='clapeta'){ const z = h*(1-ap); return [[x0,a.zc],[x0+Math.sqrt(Math.max(h*h-z*z,0)),a.zc+z]]; }
      if (a.comp==='taintor'){ const ra = 1.15*h, zp = a.zc+.4*h, a0 = Math.asin((a.zc-zp)/ra), a1 = Math.asin(Math.min((a.zc+h-zp)/ra,1)); return Array.from({length:11},(_,i) => { const t = a0+(a1-a0)*i/10+ap*(a1-a0)*1.05; return [x0+ra-ra*Math.cos(t),zp+ra*Math.sin(t)]; }); }
      return on ? null : [[x0,a.zc],[x0,Math.min(Math.max(NE+.5,a.zc+1),H)]]; };
    // Lámina sobre un vano y sus líneas; f sitúa (x, y, cota)
    const vierte = (a,r,x1,x2,cal,ent,x0,f,sigue) => { const g = [];
      const fondoU = ent, top = [[ent[0][0],NE],...cal.map(c => [c.y,c.z+c.h])], abajo = [...fondoU,...cal.map(c => [c.y,c.z])];
      const o = prisma([...abajo,...top.reverse()],x1,x2,mt.chorro,f,{esc:9}); o.renderOrder = 4; o.castShadow = false;
      const lat = denso?[.18,.5,.82]:[.5], q = r.vanos.length?Math.max(...r.vanos.map(v => v.Q/v.L)):0, l0 = Math.max(4*r.H,.35*H), zb = Math.max(a.zc-2*r.H,0);
      for (const s of lat) for (const k of [.25,.75]){ const pts = [], x = x1+(x2-x1)*s, zc = cal[0].z+k*cal[0].h; for (let e=0;e<10;e++){ const t = e/10, y = x0-l0*Math.pow(1-t,1.4)-.02, m = suave(1-(x0-y-.6*r.H)/(l0-.6*r.H)), z = (NE-(1-k)*(NE-zb)*.9-.05*r.H)*(1-m)+zc*m; pts.push({p:f(x,y,z),v:q/((NE-zb)*(1-m)+cal[0].h*m),emb:1,vt:cal[0].v*2}); }
        cal.forEach((c,j) => { if (j%2===0||j===cal.length-1) pts.push({p:f(x,c.y,c.z+k*c.h),v:c.v}); }); nueva(sigue?pts.concat(sigue(s,k)):pts); } };
    enP.forEach(({a,i,r,xa,xb}) => { const x0 = xArr(p,a.zc)+(a.perfil==='creager'?XCR*a.Hd:0), perf = perfilVert(a,x0,p.zd,bz), ks = perf.findIndex(([y,z]) => y>xAba(p,z)+.01), lip = perf[0];
      const maz = ks<0?perf:[...perf.slice(0,Math.max(ks,1)),[xAba(p,perf[ks][1]),perf[ks][1]],[xAba(p,bz),bz]];
      prisma([[xArr(p,bz),bz],[xArr(p,lip[1]),lip[1]],...maz],xa,xb,mt.vert);
      const yT = Math.max(x0+1.6*a.Hd,p.c), zAt = y => { const k = maz.findIndex(b => b[0]>=y); return k<0?bz:maz[k][1]; }, ov = Math.min(p.c*.25,2), yp = Math.min(yT,xAba(p,a.zc)+1);
      const perfA = perfilVert(a,x0,p.zd,Math.max(nivRio,0)), cal = calados(a,r,perfA,x0), ent = perf.filter(b => b[0]<x0-1e-6); ent.unshift([xArr(p,lip[1]),lip[1]]);
      let x = a.x-r.W/2; r.vanos.forEach((v,j) => { const cg = compuerta(a,r,v.on,x0); if (cg) prisma(cg,x,x+v.L,mt.comp,D,{abierta:true}); if (v.Q>0){ vierte(a,r,x+.02,x+v.L-.02,cal,ent,x0,D); const u = cal[cal.length-1]; impactos.push({p:D(x+v.L/2,u.y,Math.max(nivRio,0)),r:v.L*.5,v:u.v}); }
        x += v.L; if (j<r.N){ prisma([[xArr(p,a.zc)-ov,a.zc-.6*a.Hd],[xArr(p,a.zc)-ov,H],[p.c,H],[yp,Math.min(H,a.zc+Math.max(r.H,a.Hd)*.6)],[yp,zAt(yp)-.5],[x0,a.zc-.8]],x,x+a.bp,mt.pila); x += a.bp; } });
      if (real) prisma([[p.c*.25,H-.6],[p.c*.25,H],[p.c*.95,H],[p.c*.95,H-.6]],xa,xb,mt.losa); });

    EX.forEach(e => { const {a,r,w,xc,x0,perf,eje} = e, ff = (x,y,z) => W(x,y,z), xi = xc-w/2, zp = e.zf-.03*H, top = Math.min(Math.max(NE,a.zc)+.5*Math.max(r.H,1)+.6,H);
      prisma([[e.y0,zp],[e.y0,perf[0][1]],...perf,[e.ys,zp]],xi,xi+w,mt.vert,ff);
      for (const x of [xi-1,xi+w]) prisma([[e.y0-2*Math.max(r.H,2),zp],[e.y0-2*Math.max(r.H,2),top],[x0+a.Hd,top],[e.ys,e.zf+.45*(top-e.zf)],[e.ys,zp]],x,x+1,mt.losa,ff);
      const q = (k,l,z) => W(eje[k].x+eje[k].nx*l*eje[k].w/2,eje[k].y+eje[k].ny*l*eje[k].w/2,z), cinta = (fn,m) => { const P = [], I = [], U = []; eje.forEach((c,k) => { const s = fn(k), n = s.length; s.forEach((v,j) => { P.push(v.x,v.y,v.z); U.push(j/(n-1)*(m===mt.chorro?2:w/15),-c.s/(m===mt.chorro?9:15)); if (k&&j){ const b = P.length/3-1; I.push(b-1,b,b-n,b-1,b-n,b-n-1); } }); }); return malla(P,I,m,U); };
      const Q = r.Q, cal = calados(a,r,perf,x0), dq = eje.map(c => { const v = Math.sqrt(g2*Math.max(NE-c.z,.05))*.85; return {v,h:Q>0?Q/(v*c.w):0}; }), hm = Math.max(1.6*Math.max(...dq.map(c => c.h)),.35*Math.max(r.H,2)); cinta(k => [q(k,-1,eje[k].z+hm),q(k,-1,eje[k].z),q(k,1,eje[k].z),q(k,1,eje[k].z+hm)],mt.losa);
      if (Q>0){ const o = cinta(k => [q(k,-.98,eje[k].z+dq[k].h),q(k,.98,eje[k].z+dq[k].h)],mt.chorro); o.renderOrder = 4; o.castShadow = false; impactos.push({p:q(44,0,Math.max(nivRio,0)),r:eje[44].w*.5,v:dq[44].v}); }
      const ent = [[e.y0,perf[0][1]],...perf.filter(b => b[0]<x0-1e-6)]; let x = xi; r.vanos.forEach((v,j) => { const cg = compuerta(a,r,v.on,x0); if (cg) prisma(cg,x,x+v.L,mt.comp,ff,{abierta:true}); const xx = x; if (v.Q>0) vierte(a,r,x+.02,x+v.L-.02,cal,ent,x0,ff,(s,k) => { const l = 2*(xx+v.L*s-xi)/w-1; return eje.map((c,n) => n%2?null:{p:q(n,l*.96,c.z+k*dq[n].h),v:dq[n].v}).filter(Boolean); });
        x += v.L; if (j<r.N){ prisma([[e.y0-1.2,zp],[e.y0-1.2,top],[x0+a.Hd*.8,top],[e.ys,e.zf+.5],[e.ys,zp]],x,x+a.bp,mt.pila,ff); x += a.bp; } }); });

    // Vegetación, solo en el modo realista
    if (real){ const N = 420, P = []; for (let i=0;i<9000&&P.length<N;i++){ const w = xMin+azar(i*1.3)*(xMax-xMin), y = yMin+azar(i*2.7+5)*(yMax-yMin), h = cota(w,y), x = xDe(w); if (h<NE+.05*H&&y<pieC) continue; if (h<.1*H) continue; if (x>-.04*L&&x<L*1.04&&y>cabC-.05*H&&y<pieC+.05*H&&(info.arco||y<xAba(p,suelo(lim(x,0,L)))+.06*H)) continue;
        if (EX.some(e => (Math.abs(w-e.xc)<e.w/2+.1*H&&y<e.ys+.1*H)||e.eje.some(c => Math.hypot(w-c.x,y-c.y)<c.w/2+.09*H))) continue; if (ruido(w/(.4*H),y/(.4*H)+30)<.42) continue; P.push([w,y,h,(.045+.05*azar(i*9))*Math.min(H,90)]); }
      const co = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),mt.copa,P.length), tr = new THREE.InstancedMesh(new THREE.CylinderGeometry(.08,.12,1,5),mt.tronco,P.length), O = new THREE.Object3D(), c = new THREE.Color();
      P.forEach(([w,y,h,s],i) => { const b = W(w,y,h); O.position.set(b.x,b.y+s*.2,b.z); O.scale.set(s*.5,s*.5,s*.5); O.updateMatrix(); tr.setMatrixAt(i,O.matrix); O.position.y = b.y+s*.72; O.scale.set(s*.36,s*.52,s*.36); O.rotation.y = i; O.updateMatrix(); O.rotation.y = 0; co.setMatrixAt(i,O.matrix); const k = .75+.5*azar(i*4); co.setColorAt(i,c.setRGB(k,k*(.92+.16*azar(i)),k*.9)); }); [co,tr].forEach(o => { o.castShadow = o.receiveShadow = true; grupo.add(o); }); }

    // Encuadre, luces y fondo
    const xB = [xMin,xMax], yB = [yMin,yMax];
    const caj = []; for (const x of xB) for (const y of yB) for (const z of y===yB[1]?[base,.35*H]:[0,Math.max(H,NE)*1.1]) caj.push(W(x,y,z));
    const U = Math.hypot(xB[1]-xB[0],yB[1]-yB[0],H), diag = Math.hypot(xMax-xMin,yMax-yMin);
    luz.cielo.intensity = real?.4:.72; luz.sol.intensity = real?1.75:.34; luz.sol.color.set(real?0xfff1dc:0xffffff); luz.cielo.color.set(real?0xcfe3ff:0xffffff); luz.cielo.groundColor.set(real?0x6d6a58:0x9aa7b5);
    const cx = (xMin+xMax)/2-L/2, cz = -(yMin+yMax)/2; luz.sol.target.position.set(cx,0,cz); luz.sol.position.set(cx+.55*diag,.75*diag,cz-.6*diag); luz.sol.castShadow = real; ren.shadowMap.enabled = real;
    if (real){ const c = luz.sol.shadow; c.mapSize.set(2048,2048); Object.assign(c.camera,{left:-diag*.6,right:diag*.6,top:diag*.6,bottom:-diag*.6,near:.1*diag,far:2.4*diag}); c.camera.updateProjectionMatrix(); c.bias = -.0004; c.normalBias = .0018*diag; ren.shadowMap.needsUpdate = true; }
    ren.toneMapping = real?THREE.ACESFilmicToneMapping:THREE.NoToneMapping; ren.toneMappingExposure = 1.05; ren.outputEncoding = real?THREE.sRGBEncoding:THREE.LinearEncoding; caja.classList.toggle('real',real);
    Object.assign(d,{U,diag,caja:caj,centro:W((xB[0]+xB[1])/2,(yB[0]+yB[1])/2,H*.45),mt,impactos});

    // Animación de las líneas
    d.vMax = Math.max(1,...lineas.flat().map(q => q.v)); let tMax = 0;
    lineas = lineas.map((pts,i) => { const t = [0]; let tl = 0; for (let k=1;k<pts.length;k++){ const a = pts[k-1], b = pts[k], va = Math.max((a.v+b.v)/2,a.emb?(a.vt||1)*.22:.2), s = a.p.distanceTo(b.p)/va; t.push(t[k-1]+s); if (!a.emb) tl += s; } tMax = Math.max(tMax,tl); return {pts,t,T:t[t.length-1],fase:(i*.618034)%1}; });
    d.ritmo = tMax<2.5||tMax>12 ? serie(Math.max(tMax,.01)/5) : 1; d.dt = Math.max(tMax,.1)/3;
    if (lineas.length){ const P = [], C = []; lineas.forEach(l => { for (let k=1;k<l.pts.length;k++) for (const q of [l.pts[k-1],l.pts[k]]){ P.push(q.p.x,q.p.y,q.p.z); C.push(...color(q.v)); } }); const ge = new THREE.BufferGeometry(); ge.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); ge.setAttribute('color',new THREE.Float32BufferAttribute(C,3)); d.finas = new THREE.LineSegments(ge,mt.linea); d.finas.renderOrder = 6; grupo.add(d.finas); } else d.finas = null;
    const max = Math.max(1,lineas.reduce((s,l) => s+Math.ceil(l.T/d.dt)+1,0)), cil = new THREE.CylinderGeometry(1,1,1,6), cono = new THREE.ConeGeometry(1,1,8); cil.rotateX(Math.PI/2); cono.rotateX(Math.PI/2);
    trazos = new THREE.InstancedMesh(cil,mt.trazo,max); puntas = new THREE.InstancedMesh(cono,mt.trazo,max); const c0 = new THREE.Color(1,1,1); [trazos,puntas].forEach(o => { o.frustumCulled = false; o.renderOrder = 7; for (let i=0;i<max;i++) o.setColorAt(i,c0); grupo.add(o); });

    // Espuma y pulverización en el modo realista
    if (real&&impactos.length){ const por = Math.min(90,Math.floor(1400/impactos.length)), n = por*impactos.length, ge = new THREE.BufferGeometry(); ge.setAttribute('position',new THREE.Float32BufferAttribute(new Array(n*3).fill(0),3)); espuma = new THREE.Points(ge,new THREE.PointsMaterial({map:tex.gota,color:0xf4fbff,size:.075*H,transparent:true,opacity:.5,depthWrite:false})); espuma.frustumCulled = false; espuma.renderOrder = 8; espuma.userData = {por}; grupo.add(espuma); }

    // Cotas y rótulos con los valores definidos
    d.cotas = new THREE.Group(); grupo.add(d.cotas); const cot = pts => { const o = linea(pts,mt.cota,true); o.renderOrder = 9; d.cotas.add(o); };
    const pon = (txt,pt,cl='',lado=0) => rot.push({pt,txt,cl,lado}), k = .012*U, zL = H+.09*H;
    cot([D(0,p.c/2,H),D(0,p.c/2,zL),D(L,p.c/2,H),D(L,p.c/2,zL)]); d.cotas.add(Object.assign(linea(xs.map(x => D(x,p.c/2,zL)),mt.cota),{renderOrder:9}));
    pon(`Coronación: L = ${f(L,1)} m · c = ${f(p.c,1)} m`,D(L*.2,p.c/2,zL));
    const xh = L/2-lb*.42, yh = pieC+.02*H, b0 = D(xh,yh,0), b1 = D(xh,yh,H), b2 = D(xh,p.c,H); cot([b0,b1,b1,b2,b0.clone().add(V(-k,0,0)),b0.clone().add(V(k,0,0)),b1.clone().add(V(-k,0,0)),b1.clone().add(V(k,0,0))]); pon(`H = ${f(H,1)} m`,D(xh,yh,H*.62));
    pon(`Talud aguas abajo ${f(p.zd)}:1`,D((3*L+lb)/4*.5+(L+lb)/4,xAba(p,H*.72),H*.72),'',1); pon(`Talud aguas arriba ${f(p.zu)}:1`,D((3*L+lb)/4*.5+(L+lb)/4,xArr(p,H*.8),H*.8),'',-1);
    pon(`N.E. ${f(NE+p.z0)} m`,D(L*.8,xArr(p,Math.min(NE,H))-.5*H,NE),'agua'); if (S.NA>0) pon(`Calado aguas abajo ${f(S.NA)} m`,D(L*.5,pieC+.5*ext,S.NA),'agua');
    chorros.forEach(({q,r,g,i,y0,yf,zf}) => pon(`<b>${esc3(nom(g,q,i))}</b> ${r.on.length} × ${geoDes(q)} · cota ${f(q.ho+p.z0)}<br>Q = ${f(r.Q,1)} m³/s · v = ${f(r.Q>0?r.V:0,1)} m/s`,r.Q>0?D(q.x,Math.min(yf,yMax)+.06*H,zf):D(q.x,y0+.05*H,q.ho),g));
    const rAli = (a,i,r,pt) => pon(`<b>${esc3(nom('ali',a,i))}</b> ${r.vanos.length} ${r.vanos.length>1?'vanos':'vano'} (${a.dist?r.vanos.map(v => f(v.L,1)).join(' + '):f(a.luz,1)} m)${r.N?` · ${r.N} ${r.N>1?'pilas':'pila'} de ${f(a.bp,1)} m`:''}<br>Umbral ${f(a.zc+p.z0)} · H = ${f(r.H)} m · Q = ${f(r.Q,1)} m³/s`,pt,'ali');
    enP.forEach(({a,i,r}) => rAli(a,i,r,D(a.x,p.c/2,H*1.2))); EX.forEach(({a,i,r,xc,ys}) => rAli(a,i,r,W(xc,ys,a.zc)));
    pon(`Q total = ${f(R.Q,1)} m³/s`,W(L/2,yMax,nivRio),'agua');
    capa.innerHTML = rot.map(r => `<span class="${r.cl}">${r.txt}</span>`).join(''); rot.forEach((r,i) => r.el = capa.children[i]);

    $('sim-barra').style.background = `linear-gradient(90deg,${ESCALA.map(c => `rgb(${c})`).join(',')})`; $('sim-max').textContent = f(d.vMax,1)+' m/s';
    $('sim-datos').textContent = `Geometría a escala real · ${d.ritmo===1?'movimiento a velocidad real':d.ritmo<1?`movimiento ${f(1/d.ritmo,0)} veces más lento que el real`:`movimiento ${f(d.ritmo,0)} veces más rápido que el real`}; dentro del embalse se acelera para que se aprecie (el color sí indica la velocidad calculada).${R.Qc>0?' El vertido sobre coronación no se representa.':''}`;
    textos(); aplicarVer(); medir(); pedir();
  }
  const esc3 = s => String(s).replace(/[&<>"]/g,c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

  function aplicarVer(){ if (!d) return; [d.finas,trazos,puntas].forEach(o => { if (o) o.visible = ver.lineas; }); d.cotas.visible = ver.cotas; capa.hidden = !ver.cotas; }

  /* ---------- Movimiento ---------- */
  const O = {};
  function en(l,t){ let a = 0, b = l.t.length-1; while (b-a>1){ const m = (a+b)>>1; if (l.t[m]<=t) a = m; else b = m; } const s = l.t[b]-l.t[a]||1, u = lim((t-l.t[a])/s,0,1); return [l.pts[a].p,l.pts[b].p,u,l.pts[a].v+(l.pts[b].v-l.pts[a].v)*u]; }
  function mover(){
    const o = O.o||(O.o = new THREE.Object3D()), c = O.c||(O.c = new THREE.Color()), A = O.a||(O.a = V(0,0,0)), B = O.b||(O.b = V(0,0,0)); let k = 0; const gr = .0011*d.U/Math.sqrt(zoom);
    if (ver.lineas) for (const l of lineas) for (let t=((tiempo/d.dt+l.fase)%1)*d.dt;t<l.T;t+=d.dt){ if (k>=trazos.count) break; const e = en(l,t), i = en(l,Math.max(t-.3*d.dt,0)); B.lerpVectors(e[0],e[1],e[2]); A.lerpVectors(i[0],i[1],i[2]); let lg = A.distanceTo(B); if (lg<1e-3) continue; const mx = .09*d.U; if (lg>mx){ A.lerpVectors(B,A,mx/lg); lg = mx; }
      c.setRGB(...color(e[3])); o.position.lerpVectors(A,B,.5); o.up.set(0,1,0); o.lookAt(B); o.scale.set(gr,gr,lg); o.updateMatrix(); trazos.setMatrixAt(k,o.matrix); trazos.setColorAt(k,c); o.position.copy(B); o.scale.set(gr*2.7,gr*2.7,gr*8); o.updateMatrix(); puntas.setMatrixAt(k,o.matrix); puntas.setColorAt(k,c); k++; }
    o.position.set(0,0,0); o.scale.set(0,0,0); o.updateMatrix(); for (;k<trazos.count;k++){ trazos.setMatrixAt(k,o.matrix); puntas.setMatrixAt(k,o.matrix); }
    for (const m of [trazos,puntas]){ m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
    if (!real) return;
    const s = tiempo/d.ritmo; tex.ondas.offset.set(s*.006,-s*.012); tex.espuma.offset.y = s*1.3%1;
    if (espuma){ const P = espuma.geometry.attributes.position, por = espuma.userData.por; d.impactos.forEach((q,i) => { for (let j=0;j<por;j++){ const n = i*por+j, vida = 1.6, t = ((s+azar(n)*vida)%vida), an = azar(n*3.3)*6.283, u = .3*Math.min(q.v,22)*azar(n*5.1), sube = .32*Math.min(q.v,22)*(.25+.75*azar(n*7.7));
        if (q.tr&&j%3===0){ const tr = q.tr, m = ((t/vida+azar(n*2.2))%1)*(tr.length-1), a = Math.floor(m), b = Math.min(a+1,tr.length-1), e = m-a, pa = tr[a], pb = tr[b], ds = (azar(n*8.8)-.5)*2.6*pa.a; P.setXYZ(n,pa.p.x+(pb.p.x-pa.p.x)*e+ds,pa.p.y+(pb.p.y-pa.p.y)*e+(azar(n*6.1)-.5)*2*pa.b,pa.p.z+(pb.p.z-pa.p.z)*e); }
        else P.setXYZ(n,q.p.x+Math.cos(an)*(q.r*azar(n*2.1)+u*t),q.p.y+Math.max(sube*t-4.9*t*t,0)+.2,q.p.z+Math.sin(an)*(q.r*.6*azar(n*4.1)+u*t)-1.5*t); } }); P.needsUpdate = true; }
  }
  function pintar(){
    if (!d||!ren) return; mover();
    const dir = V(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el)), der = V(-Math.cos(az),0,-Math.sin(az)), arr = new THREE.Vector3().crossVectors(dir,der), tv = Math.tan(cam.fov*Math.PI/360)*.94, th = tv*cam.aspect, ctr = d.centro.clone(); let dist = 2*d.U;
    for (let it=0;it<6;it++){ let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const q of d.caja){ const r = q.clone().sub(ctr), pr = Math.max(.05*d.U,dist-r.dot(dir)), a = r.dot(der)/pr, b = r.dot(arr)/pr; x0 = Math.min(x0,a); x1 = Math.max(x1,a); y0 = Math.min(y0,b); y1 = Math.max(y1,b); } ctr.addScaledVector(der,(x0+x1)/2*dist).addScaledVector(arr,(y0+y1)/2*dist); dist *= Math.max((x1-x0)/2/th,(y1-y0)/2/tv); }
    dist /= zoom; cam.near = Math.max(dist*.02,.2); cam.far = dist+4*d.diag; cam.updateProjectionMatrix(); cam.position.copy(ctr).addScaledVector(dir,dist); cam.up.set(0,1,0); cam.lookAt(ctr); cam.updateMatrixWorld(); ren.render(esc,cam); rotular();
  }
  function rotular(){
    if (!ver.cotas) return; const w = caja.clientWidth, h = caja.clientHeight, pues = [];
    for (const r of rot){ const q = r.pt.clone().project(cam), an = r.el.offsetWidth, al = r.el.offsetHeight; let x = (q.x+1)/2*w, y = (1-q.y)/2*h; const fuera = r.lado*Math.cos(az)<0||q.z>1||x<-20||x>w+20||y<-20||y>h+20; r.el.style.visibility = fuera?'hidden':''; if (fuera) continue; x = lim(x,an/2+3,w-an/2-3); y = lim(y,al/2+3,h-al/2-3);
      const libre = yy => yy>al/2&&yy<h-al/2&&pues.every(o => Math.abs(o.x-x)>(o.an+an)/2+3||Math.abs(o.y-yy)>(o.al+al)/2+2); for (let s=0;s<h;s+=3){ if (libre(y+s)){ y += s; break; } if (libre(y-s)){ y -= s; break; } }
      pues.push({x,y,an,al}); r.el.style.left = x/w*100+'%'; r.el.style.top = y/h*100+'%'; }
  }
  function pedir(){ if (!pedido&&d) pedido = requestAnimationFrame(cuadro); }
  function cuadro(ahora){ pedido = 0; if (!d||!visible||document.hidden){ previo = 0; return; } if (marcha&&previo) tiempo += Math.min(.1,(ahora-previo)/1000)*d.ritmo; previo = marcha?ahora:0; pintar(); if (marcha) pedir(); }
  return {actualizar(){ clearTimeout(espera); espera = setTimeout(construir,d?70:0); }};
})();
presa3d.actualizar();
