/* ===== Telas gerais e navegação ===== */
const nomeSeguro = s => s.replace(/[\/\\:*?"<>|]+/g,'-').replace(/\s+/g,' ').trim().slice(0,120);
function baixarArquivo(nome,conteudo){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([conteudo],{type:'application/json'})); a.download=nomeSeguro(nome)+'.json';
  document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),10000);
}
const paraResumir = (nome,ids) => JSON.stringify({caderno:nome,questoes:ids.map((id,i)=>{ const q=D.q.get(id);
  return {id,ordem:i+1,assunto:q.assunto,banca:q.banca,ano:q.ano,enunciado:q.enunciado,alternativas:q.alternativas,gabarito:gab(q)}; })},null,1);
const link=(href,titulo,info,extra='')=>`<a class="cartao" href="${href}" ${extra}><b>${titulo}</b><div class="suave">${info}</div></a>`;
const listaAssuntos = () => MATERIAS.map(([m,,l])=>`<h3>${m}</h3>${l.map(([c,n])=>`<label class="op"><input type="checkbox" name="as" value="${c}"> ${esc(n)}</label>`).join('')}`).join('');

/* ----- Início ----- */
async function telaInicio(){
  const dias=Math.round((new Date(DATA_PROVA+'T00:00')-new Date(hoje()+'T00:00'))/864e5);
  const erros=idsDoCaderno('erros').length, cards=(await todos('flashcards')).length;
  const ultimo=(await pegar('config','ultimo'))?.valor, bk=(await pegar('config','backup'))?.valor;
  const desempenho=bloco=>{ const u=[...D.ultima.values()].filter(r=>ASSUNTOS[D.q.get(r.qid)?.assunto]?.bloco===bloco);
    if(!u.length) return 'sem respostas ainda';
    const p=Math.round(u.filter(acertou).length*100/u.length); return `${p}% ${p>=50?'✅ acima do corte':'⚠️ abaixo do corte'} (${u.length} questões)`; };
  tela().innerHTML=`
    <div class="cartao"><span class="grande">${Math.max(0,dias)}</span> ${dias>0?'dias para a prova (14/02/2027)':'— é dia de prova ou ela já passou'}</div>
    ${D.q.size && (!bk||Date.now()-bk>7*864e5)?'<div class="alerta">💾 '+(bk?'Seu último backup tem mais de 7 dias.':'Você ainda não fez backup.')+' <a href="#/backup">Fazer agora</a></div>':''}
    ${ultimo&&D.q.has(ultimo.qid)?'<div class="linha"><button class="pri" id="cont">▶ Continuar de onde parei</button></div>':''}
    <div class="cartao"><b>Corte (mínimo 50%)</b><div>Gerais: ${desempenho('G')}</div><div>Específicos: ${desempenho('E')}</div></div>
    <div class="grade">
      ${link('#/cadernos','📚 Cadernos',`${D.c.size} cadernos · ${D.q.size} questões`)}
      ${link('#/resumos','📝 Resumos',`${D.r.size} resumos`)}
      ${link('#/c/erros','❌ Caderno de erros',`${erros} questões para refazer`)}
      <div class="cartao"><b>🃏 Flashcards</b><div class="suave">${cards} criados · estudo na Etapa 3</div></div>
      <div class="cartao"><b>📈 Acompanhamento e revisões</b><div class="suave">chegam na Etapa 2</div></div>
      <div class="cartao"><b>➕ Mais</b><div class="suave">Lei seca, simulados, mídias e favoritos: Etapa 3</div></div>
    </div>
    <h2></h2><div class="grade">
      ${link('#/importar','⬆️ Importar','questões e resumos')}
      ${link('#/backup','💾 Backup',bk?'último: '+new Date(bk).toLocaleDateString('pt-BR'):'nunca feito')}
      ${link('#/ajuda','❓ Ajuda','fluxo, caneta, instalação')}
    </div>`;
  const c=document.getElementById('cont');
  if(c) c.onclick=()=>abrirCaderno(ultimo.caderno,ultimo.qid);
}
function abrirCaderno(cid,qid){
  sessao={id:cid,ids:idsDoCaderno(cid)};
  if(qid && !sessao.ids.includes(qid)) sessao.ids.unshift(qid);   // ex.: saiu do caderno de erros ao acertar
  location.hash=`#/q/${encodeURIComponent(cid)}/${Math.max(0,sessao.ids.indexOf(qid))}`;
}
const progresso = ids => { const r=ids.filter(i=>D.ultima.has(i)); return `${r.length}/${ids.length} resolvidas · ${r.filter(i=>!errada(i)).length} certas`; };

/* ----- Cadernos ----- */
function telaCadernos(){
  const grupos=new Map();
  for(const c of D.c.values()){
    const as=[...new Set(c.itens.map(x=>D.q.get(x.qid)?.assunto).filter(Boolean))];
    const alvo=c.alvos.length===1&&ASSUNTOS[c.alvos[0]]?c.alvos[0]:(!c.alvos.length&&as.length===1?as[0]:null);
    const k=alvo?ASSUNTOS[alvo].ordem:999;
    if(!grupos.has(k)) grupos.set(k,{alvo,lista:[]}); grupos.get(k).lista.push(c);
  }
  let h='<div class="linha"><a class="btn pri" href="#/novo">➕ Caderno personalizado</a><a class="btn" href="#/exportar">📤 Exportar assunto para resumir</a></div>', mat='';
  for(const [,g] of [...grupos].sort((a,b)=>a[0]-b[0])){
    const m=g.alvo?ASSUNTOS[g.alvo].materia:'Mistos';
    if(m!==mat) h+=`<h2>${mat=m}</h2>`;
    if(g.alvo && nomeAssunto(g.alvo)!==m) h+=`<h3>${esc(nomeAssunto(g.alvo))}</h3>`;
    h+=g.lista.sort((a,b)=>a.nome.localeCompare(b.nome,'pt')).map(c=>link(`#/c/${c.id}`,esc(c.nome)+(c.alvos.length>1?' <span class="selo">misto</span>':''),progresso(idsDoCaderno(c.id)))).join('');
  }
  tela().innerHTML=h+(D.c.size?'':'<p class="cartao">Nenhum caderno ainda. <a href="#/importar">Importe suas questões.</a></p>');
}
async function telaCaderno(cid){
  const ids=idsDoCaderno(cid), c=D.c.get(cid), pos=(await pegar('config','pos:'+cid))?.valor;
  tela().innerHTML=`<div class="cartao"><b>${esc(nomeDoCaderno(cid))}</b><div class="suave">${progresso(ids)}</div>
    ${c&&c.totalLotes>c.lotes.length?`<div class="alerta">Faltam lotes: recebidos ${c.lotes.join(', ')} de ${c.totalLotes}.</div>`:''}</div>
    <div class="linha"><button class="pri" id="cont" ${ids.length?'':'disabled'}>▶ ${ids.includes(pos)?'Continuar':'Começar'}</button>
      <button id="ini" ${ids.length?'':'disabled'}>Do início</button><button id="exp" ${ids.length?'':'disabled'}>📤 Exportar para resumir</button></div>
    ${c?`<h3>Gerenciar</h3><div class="linha"><button class="perigo" id="del">Apagar caderno</button><button class="perigo" id="delq">Apagar caderno e questões</button>
      ${c.totalLotes>1?c.lotes.map(l=>`<button class="perigo" data-lote="${l}">Apagar lote ${l}/${c.totalLotes}</button>`).join(''):''}</div>`:''}`;
  const $=s=>tela().querySelector(s);
  $('#cont').onclick=()=>abrirCaderno(cid,ids.includes(pos)?pos:ids[0]);
  $('#ini').onclick=()=>abrirCaderno(cid,ids[0]);
  $('#exp').onclick=()=>baixarArquivo('resumir - '+nomeDoCaderno(cid),paraResumir(nomeDoCaderno(cid),ids));
  if(!c) return;
  $('#del').onclick=async()=>{ if(!confirm(`Apagar o caderno "${c.nome}"? As questões continuam guardadas.`)) return; await apagarCaderno(c,false); location.hash='#/cadernos'; };
  $('#delq').onclick=async()=>{ if(!confirm(`Apagar o caderno "${c.nome}" e as questões que só existem nele?`)) return; await apagarCaderno(c,true); location.hash='#/cadernos'; };
  tela().querySelectorAll('[data-lote]').forEach(b=>b.onclick=async()=>{
    const l=+b.dataset.lote; if(!confirm(`Apagar o lote ${l} e as questões que só existem nele?`)) return;
    await apagarLote(c,l); rotear();
  });
}
const soDele = (c,qid) => ![...D.c.values()].some(o=>o.id!==c.id&&o.itens.some(x=>x.qid===qid));
async function apagarCaderno(c,comQuestoes){
  const saem=comQuestoes?c.itens.filter(x=>soDele(c,x.qid)).map(x=>['questoes',x.qid,true]):[];
  await transacao([['cadernos',c.id,true],...saem]); await carregar();
}
async function apagarLote(c,l){
  const saem=c.itens.filter(x=>x.lote===l&&soDele(c,x.qid)).map(x=>['questoes',x.qid,true]);
  c.itens=c.itens.filter(x=>x.lote!==l); c.lotes=c.lotes.filter(x=>x!==l); delete c.arqs?.[l];
  await transacao([...saem,c.itens.length?['cadernos',c]:['cadernos',c.id,true]]); await carregar();
}
function telaNovo(){
  tela().innerHTML=`<form id="f"><label>Nome<br><input type="text" name="nome" placeholder="Meu caderno"></label>
    <h3>Bancas (nenhuma marcada = todas)</h3><div class="linha">${['FURB','FEPESE','Fundatec','Outras'].map((b,i)=>`<label class="op"><input type="checkbox" name="bc" value="${i}"> ${b}</label>`).join('')}</div>
    <div class="linha"><label>Quantidade <input type="number" name="qt" value="20" min="1"></label>
      <label>Questões <select name="fi"><option value="todas">todas</option><option value="novas">não resolvidas</option><option value="erradas">que errei</option><option value="revisar">marcadas para revisar</option></select></label>
      <label>Ordem <select name="or"><option value="banca">por banca</option><option value="azar">aleatória</option></select></label></div>
    <h2>Assuntos (nenhum marcado = todos)</h2>${listaAssuntos()}
    <div class="linha"><button class="pri">Criar caderno</button></div></form>`;
  document.getElementById('f').onsubmit=async e=>{
    e.preventDefault(); const f=new FormData(e.target), as=f.getAll('as'), bc=f.getAll('bc').map(Number), fi=f.get('fi');
    let l=[...D.q.values()].filter(q=>(!as.length||as.includes(q.assunto))&&(!bc.length||bc.includes(postoBanca(q.banca))))
      .filter(q=>fi==='todas'||(fi==='novas'&&!D.ultima.has(q.id))||(fi==='erradas'&&errada(q.id))||(fi==='revisar'&&paraRevisar(q.id)))
      .map((q,i)=>({qid:q.id,lote:1,ordem:i}));
    if(!l.length) return avisar('Nenhuma questão com esses filtros.');
    if(f.get('or')==='azar') for(let i=l.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [l[i],l[j]]=[l[j],l[i]]; }
    else l.sort(comparar);
    l=l.slice(0,Math.max(1,+f.get('qt')||20));
    const alvos=[...new Set(l.map(x=>D.q.get(x.qid).assunto))];
    const c={id:'p'+Date.now(),nome:f.get('nome').trim()||'Personalizado '+new Date().toLocaleDateString('pt-BR'),alvos,itens:l,lotes:[1],totalLotes:1,personalizado:true,criado:Date.now()};
    await gravar('cadernos',c); location.hash='#/c/'+c.id;
  };
}
function telaExportar(){
  tela().innerHTML=`<p>Junta as questões de cada assunto marcado, sem repetir. Sai um arquivo por assunto.</p>
    <label class="op"><input type="checkbox" id="so" checked> Somente questões sem resumo</label>
    <form id="f">${listaAssuntos()}<div class="linha"><button class="pri">Exportar</button></div></form>`;
  document.getElementById('f').onsubmit=async e=>{
    e.preventDefault(); const so=document.getElementById('so').checked; let n=0;
    for(const a of new FormData(e.target).getAll('as')){
      const ids=[...D.q.values()].filter(q=>q.assunto===a&&(!so||!D.r.has(q.id))).map((q,i)=>({qid:q.id,lote:1,ordem:i})).sort(comparar).map(x=>x.qid);
      if(!ids.length) continue;
      baixarArquivo('resumir - '+nomeAssunto(a),paraResumir(nomeAssunto(a),ids)); n++;
      await new Promise(r=>setTimeout(r,500));
    }
    avisar(n?`${n} arquivo(s) baixado(s).`:'Nada para exportar.');
  };
}

/* ----- Caderno de resumos ----- */
let filtroResumo='';
function telaResumos(){
  const ops=[...D.c.values()].map(c=>`<option value="c:${c.id}">${esc(c.nome)}</option>`).join('');
  const mats=MATERIAS.map(([m])=>`<option value="m:${m}">${m}</option>`).join('');
  const ass=Object.entries(ASSUNTOS).map(([c,a])=>`<option value="a:${c}">${esc(a.nome)}</option>`).join('');
  tela().innerHTML=`<label>Mostrar <select id="fil" style="max-width:100%"><option value="">Escolha…</option><optgroup label="Caderno">${ops}</optgroup><optgroup label="Matéria">${mats}</optgroup><optgroup label="Assunto">${ass}</optgroup></select></label><div id="lista"></div>`;
  const sel=document.getElementById('fil'), lista=document.getElementById('lista');
  const mostrar=()=>{
    filtroResumo=sel.value; lista.innerHTML=''; if(!sel.value) return;
    const t=sel.value[0], v=sel.value.slice(2);
    const ids=t==='c'?idsDoCaderno(v):[...D.q.values()].filter(q=>t==='a'?q.assunto===v:ASSUNTOS[q.assunto]?.materia===v).map((q,i)=>({qid:q.id,lote:1,ordem:i})).sort(comparar).map(x=>x.qid);
    const com=ids.filter(i=>D.r.has(i));
    lista.append(el(`<p class="suave">${com.length} resumos em ${ids.length} questões</p>`));
    com.forEach(id=>{
      const q=D.q.get(id);
      const item=el(`<section><button class="btn">Abrir questão · ${esc(q.banca)} ${q.ano||''} · Gabarito ${rotulo(q,gab(q))}</button></section>`);
      item.querySelector('button').onclick=()=>location.hash=`#/q/uma-${encodeURIComponent(id)}/0`;
      item.append(blocoResumo(q)); lista.append(item);
    });
  };
  sel.value=filtroResumo; if(sel.selectedIndex<0) sel.value=''; sel.onchange=mostrar; mostrar();
}

/* ----- Importar ----- */
function telaImportar(aba){
  aba=['resumos','gerenciar'].includes(aba)?aba:'questoes';
  const abas=`<div class="linha abas">${[['questoes','Questões (JSON)'],['resumos','Resumos (texto)'],['gerenciar','Gerenciar']]
    .map(([k,r])=>`<a class="btn ${aba===k?'pri':''}" href="#/importar/${k}">${r}</a>`).join('')}</div>`;
  if(aba==='gerenciar') return telaGerenciar(abas);
  const q=aba==='questoes';
  tela().innerHTML=abas+`<div class="cartao">
      <p><b>${q?'Arquivos .json':'Arquivos .md / .txt'}</b> (pode escolher vários)</p>
      <input type="file" id="arq" multiple accept="${q?'.json,application/json,text/plain':'.md,.txt,text/plain,text/markdown'}">
      <p>…ou cole aqui</p><textarea id="colado"></textarea>
      <div class="linha"><button class="pri" id="ok">Importar</button></div></div><div id="rel"></div>`;
  const $=s=>tela().querySelector(s);
  $('#ok').onclick=async()=>{
    const arquivos=[...$('#arq').files], colado=$('#colado').value, rel=$('#rel'), botao=$('#ok');
    if(!arquivos.length && !colado.trim()){ avisar('Escolha arquivos ou cole o texto'); return; }
    botao.disabled=true;
    const textos=[], falhas=[];
    // um arquivo de cada vez: se um falhar, os outros entram e o nome dele aparece
    for(const [i,f] of arquivos.entries()){
      rel.innerHTML=`<p>Lendo arquivo ${i+1} de ${arquivos.length}: ${esc(f.name)}</p>`;
      try{ textos.push([f.name,await lerArquivo(f)]); }
      catch(e){ falhas.push(`${f.name}: o tablet não entregou o arquivo (${e.name}). Baixe-o para o aparelho e tente de novo.`); }
    }
    if(colado.trim()) textos.push(['Texto colado',colado]);
    rel.innerHTML='<p>Importando…</p>';
    try{
      const {rq,rr,nada}=await importarTexto(textos); let h=falhas.map(n=>`<div class="alerta">${esc(n)}</div>`).join('');
      if(rq) h+=`<div class="cartao"><b>Questões:</b> ${rq.importadas} importadas · ${rq.existentes} já existiam · ${rq.recusadas.length} recusadas
        ${rq.recusadas.map(n=>`<div class="alerta">${esc(n)}</div>`).join('')}${rq.faltam.map(n=>`<div class="alerta">${esc(n)}</div>`).join('')}${[...rq.cadernos].map(n=>`<div>📚 ${esc(n)}</div>`).join('')}</div>`;
      if(rr) h+=`<div class="cartao"><b>Resumos:</b> ${rr.ligados} ligados · ${rr.semQuestao} sem questão · ${rr.repetidos} repetidos · ${rr.divergentes.length} gabarito divergente
        ${rr.divergentes.length?`<div class="alerta">⚠️ Gabarito diferente em: ${rr.divergentes.map(esc).join(', ')}</div>`:''}</div>`;
      nada.forEach(n=>h+=`<div class="alerta">${esc(n)}: não reconheci questões nem resumos.</div>`);
      rel.innerHTML=`<p><b>Arquivos lidos: ${textos.length-(colado.trim()?1:0)} de ${arquivos.length}</b></p>`+h;
      $('#arq').value=''; $('#colado').value=''; await carregar();
    }catch(e){ rel.innerHTML=`<div class="alerta">Não foi possível importar; nada foi alterado. ${esc(e.message)}</div>`; }
    botao.disabled=false; rel.scrollIntoView({block:'nearest'});
  };
}
async function lerArquivo(f){
  try{ return await f.text(); }
  catch(e){ await new Promise(ok=>setTimeout(ok,800)); return await f.text(); }
}
function telaGerenciar(abas){
  const cads=[...D.c.values()].filter(c=>!c.personalizado).sort((a,b)=>b.criado-a.criado || a.nome.localeCompare(b.nome,'pt'));
  tela().innerHTML=abas+(cads.map(c=>`<div class="cartao"><div class="linha entre"><b>${esc(c.nome)}</b><button class="perigo" data-cad="${c.id}">Apagar caderno</button></div>
    <div class="suave">${c.itens.length} questões</div>
    ${[...c.lotes].sort((a,b)=>a-b).map(l=>{ const a=c.arqs?.[l];
      return `<div class="linha entre lote"><span>Lote ${l}/${c.totalLotes} <span class="suave">${c.itens.filter(x=>x.lote===l).length} questões${a?` · ${new Date(a.em).toLocaleDateString('pt-BR')} · ${esc(a.arquivo)}`:''}</span></span>
        <button class="perigo" data-cad="${c.id}" data-l="${l}">Apagar lote</button></div>`; }).join('')}</div>`).join('') || '<p class="cartao">Nenhum caderno importado.</p>');
  tela().querySelectorAll('[data-cad]').forEach(b=>b.onclick=()=>{
    const c=D.c.get(b.dataset.cad), l=+b.dataset.l;
    const d=janela(`<h3>${l?'Apagar lote '+l:'Apagar caderno'}</h3><p><b>${esc(c.nome)}</b></p>
      <div class="linha">${l?'':'<button class="perigo" data-so>Só o caderno</button>'}<button class="perigo" data-q>${l?'Lote':'Caderno'} e questões</button></div>`);
    const fazer=async f=>{ d.close(); const y=scrollY; await f(); telaGerenciar(abas); scrollTo(0,y); };
    d.querySelector('[data-q]').onclick=()=>fazer(()=>l?apagarLote(c,l):apagarCaderno(c,true));
    if(!l) d.querySelector('[data-so]').onclick=()=>fazer(()=>apagarCaderno(c,false));
  });
}

/* ----- Backup ----- */
async function gerarBackup(){
  const lojas={}; for(const n of Object.keys(LOJAS)) lojas[n]=await todos(n);
  return JSON.stringify({app:'kauan-estuda',versao:1,data:Date.now(),lojas});
}
async function restaurarBackup(texto){
  const b=JSON.parse(texto);
  if(b.app!=='kauan-estuda'||!b.lojas?.questoes) throw new Error('este arquivo não é um backup do Kauan Estuda');
  const nomes=Object.keys(LOJAS);
  await transacao(nomes.flatMap(n=>(b.lojas[n]||[]).map(v=>[n,v])), nomes);
}
async function telaBackup(){
  const bk=(await pegar('config','backup'))?.valor;
  tela().innerHTML=`<div class="cartao"><p>Último backup: <b>${bk?new Date(bk).toLocaleString('pt-BR'):'nunca'}</b></p>
    <p>O arquivo leva tudo. Guarde uma cópia fora do tablet (Drive ou OneDrive).</p><button class="pri" id="exp">💾 Exportar backup</button></div>
    <div class="cartao"><p>Restaurar <b>substitui</b> tudo o que está no app.</p><input type="file" id="arq" accept=".json,application/json"></div>`;
  document.getElementById('exp').onclick=async()=>{ await gravar('config',{chave:'backup',valor:Date.now()}); baixarArquivo('kauan-estuda-backup-'+hoje(),await gerarBackup()); rotear(); };
  document.getElementById('arq').onchange=async e=>{
    const f=e.target.files[0]; if(!f) return;
    if(!confirm('Substituir todos os dados do app pelos deste backup?')) return;
    try{ await restaurarBackup(await f.text()); await aplicarAparencia(); avisar('Backup restaurado.'); location.hash='#/'; }
    catch(err){ avisar('Não restaurei: '+err.message); }
  };
}
async function telaAjuda(){
  const modo=(await pegar('config','caneta'))?.valor||'auto';
  tela().innerHTML=`<div class="cartao"><h3>Fluxo</h3><ol><li>Em <b>Importar → Questões</b>, escolha os arquivos (.json) e toque em <b>Importar</b>.</li><li>Resolva em <b>Cadernos</b>.</li><li>Use <b>Exportar para resumir</b>, envie ao Claude e importe o .md que voltar.</li></ol></div>
    <div class="cartao"><h3>Backup</h3><p>Os dados ficam só neste tablet. Limpar os dados do Chrome apaga tudo: exporte um backup pelo menos uma vez por semana. Atualizações do app não apagam nada.</p></div>
    <div class="cartao"><h3>Modo caneta</h3><p><b>Xiaomi:</b> só a caneta desenha, o dedo rola. <b>Simples:</b> um dedo desenha, dois rolam. <b>Automático:</b> começa como simples e muda ao detectar a caneta Xiaomi. Os riscos não são salvos.</p>
      <label>Tipo de caneta <select id="mc"><option value="auto">Automático</option><option value="simples">Caneta simples</option><option value="xiaomi">Caneta Xiaomi</option></select></label></div>
    <div class="cartao"><h3>Instalar no tablet</h3><p>Abra o site no Chrome, toque em ⋮ e em <b>Instalar app</b> (ou "Adicionar à tela inicial"). Abra uma vez com internet; depois funciona offline.</p></div>`;
  const s=document.getElementById('mc'); s.value=modo; s.onchange=()=>gravar('config',{chave:'caneta',valor:s.value});
}

/* ----- Navegação ----- */
async function aplicarAparencia(){
  const tema=(await pegar('config','tema'))?.valor || (matchMedia('(prefers-color-scheme: dark)').matches?'escuro':'claro');
  document.documentElement.dataset.tema=tema;
  document.documentElement.style.setProperty('--fonte',((await pegar('config','fonte'))?.valor||18)+'px');
}
let fila=Promise.resolve();
function rotear(){ return fila=fila.then(desenharRota).catch(e=>{ console.error(e); avisar('Erro: '+e.message); }); }
async function desenharRota(){
  const [,r='',a,b]=location.hash.split('/');
  await Crono.parar(); Caneta.sair(); document.querySelectorAll('dialog').forEach(d=>d.remove());
  await carregar();
  const titulos={'':'Kauan Estuda',cadernos:'Cadernos',c:'Caderno',q:'Questão',novo:'Caderno personalizado',exportar:'Exportar assunto',resumos:'Resumos',importar:'Importar',backup:'Backup',ajuda:'Ajuda'};
  document.getElementById('titulo').textContent=titulos[r]??'Kauan Estuda';
  const v=document.getElementById('voltar'); v.hidden=r==='';
  const paraCadernos=['q','c','novo','exportar'].includes(r);
  v.href=paraCadernos?'#/cadernos':'#/'; v.textContent=paraCadernos?'← Cadernos':'← Voltar';
  const id=a?decodeURIComponent(a):'';
  window.scrollTo(0,0);
  if(r==='cadernos') telaCadernos(); else if(r==='c') await telaCaderno(id); else if(r==='q') await telaQuestao(id,+b||0);
  else if(r==='novo') telaNovo(); else if(r==='exportar') telaExportar(); else if(r==='resumos') telaResumos();
  else if(r==='importar') telaImportar(a); else if(r==='backup') await telaBackup(); else if(r==='ajuda') await telaAjuda();
  else await telaInicio();
}
async function iniciarApp(){
  await abrirBD(); await aplicarAparencia();
  navigator.storage?.persist?.();
  const fonte=async d=>{ const f=Math.min(28,Math.max(14,((await pegar('config','fonte'))?.valor||18)+d)); await gravar('config',{chave:'fonte',valor:f}); await aplicarAparencia(); Caneta.limpar(); };
  document.getElementById('fonteMenos').onclick=()=>fonte(-2);
  document.getElementById('fonteMais').onclick=()=>fonte(2);
  document.getElementById('tema').onclick=async()=>{ await gravar('config',{chave:'tema',valor:document.documentElement.dataset.tema==='escuro'?'claro':'escuro'}); await aplicarAparencia(); Caneta.limpar(); };
  addEventListener('hashchange',rotear); await rotear();
  if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
}
iniciarApp();
