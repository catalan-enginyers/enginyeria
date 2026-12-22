// Pinta la versión en el pie y abre la ventana de información.
// Cada página se identifica con <body data-herramienta="..."> (ver versiones.js).
(function(){
  const ficha = VERSIONES[document.body.dataset.herramienta];
  if (!ficha) return;
  const TXT = {
    es:{version:'Versión',revision:'Revisión',info:'Información',titulo:'Registro de versiones',fecha:'Fecha',cambios:'Cambios respecto a la anterior',
        nota:'La versión cambia con las modificaciones estructurantes; la revisión, con los cambios pequeños.',cerrar:'Cerrar',ver:'Ver el registro de versiones'},
    ca:{version:'Versió',revision:'Revisió',info:'Informació',titulo:'Registre de versions',fecha:'Data',cambios:"Canvis respecte a l'anterior",
        nota:'La versió canvia amb les modificacions estructurants; la revisió, amb els canvis petits.',cerrar:'Tancar',ver:'Veure el registre de versions'}
  };
  const idioma = () => document.documentElement.lang === 'ca' ? 'ca' : 'es';
  const tr = v => (v && typeof v === 'object' && !Array.isArray(v)) ? (v[idioma()] || v.es) : v;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

  const dlg = document.createElement('dialog');
  dlg.className = 'dlg-ver';
  dlg.setAttribute('aria-labelledby', 'dlg-ver-tit');
  document.body.appendChild(dlg);
  dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-cerrar]')) dlg.close(); });
  const abrir = () => dlg.showModal();

  function pintar(){
    const x = TXT[idioma()], h = ficha.historial, v = h[0];
    document.querySelectorAll('[data-info]').forEach(b => { b.textContent = x.info; b.onclick = abrir; });
    document.querySelectorAll('[data-version]').forEach(p => {
      p.innerHTML = `<button type="button" class="ver-btn" title="${x.ver}">${x.version} ${v.version} · ${x.revision} ${v.revision}</button> ${esc(v.fecha)}`;
      p.firstChild.onclick = abrir;
    });
    dlg.innerHTML = `<div class="dv"><h2 id="dlg-ver-tit">${esc(tr(ficha.nombre))}</h2><p>${esc(tr(ficha.descripcion))}</p>
      <h3>${x.titulo}</h3>
      <table><thead><tr><th>${x.version}</th><th>${x.revision}</th><th>${x.fecha}</th><th>${x.cambios}</th></tr></thead><tbody>${
        h.map((r,i) => { const c = tr(r.cambios);
          return `<tr${i ? '' : ' class="actual"'}><td data-l="${x.version}">${r.version}</td><td data-l="${x.revision}">${r.revision}</td><td>${esc(r.fecha)}</td><td>${
            c.length > 1 ? '<ul>' + c.map(t => `<li>${esc(t)}</li>`).join('') + '</ul>' : esc(c[0])}</td></tr>`; }).join('')
      }</tbody></table><p>${x.nota}</p>
      <div class="dv-pie"><button type="button" data-cerrar>${x.cerrar}</button></div></div>`;
  }
  pintar();
  new MutationObserver(pintar).observe(document.documentElement, {attributes:true, attributeFilter:['lang']});
})();
