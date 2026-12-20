/* Funciona offline. Ao publicar mudanças, aumente a VERSAO. Não mexe no IndexedDB. */
const VERSAO='kauan-estuda-v15';
const ARQUIVOS=['./','index.html','estilo.css','dados.js','db.js','importar.js','caneta.js','questao.js','estudo.js','etapa3.js','leitor.js','pdf.min.js','pdf.worker.min.js','pdf-lib.min.js','app.js','manifest.webmanifest','icon-192.png','icon-512.png','fundo.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(VERSAO).then(c=>c.addAll(ARQUIVOS.map(a=>new Request(a,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys()
  .then(l=>Promise.all(l.filter(k=>k.startsWith('kauan-estuda-')&&k!==VERSAO).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin) return;
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)));
});
