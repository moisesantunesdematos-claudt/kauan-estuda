/* ===== Importação de questões (JSON) e resumos (Markdown) ===== */
const norm = s => String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
function hash(s){ let a=2166136261,b=5381; for(const c of s){ a=Math.imul(a^c.codePointAt(0),16777619)>>>0; b=(Math.imul(b,33)^c.codePointAt(0))>>>0; } return a.toString(36)+b.toString(36); }
const chaveProva = q => (q.banca&&q.ano&&q.orgao&&q.cargo&&q.numero!=null) ? norm([q.banca,q.ano,q.orgao,q.cargo,q.numero].join('|')) : null;
const chaveTexto = q => norm(q.enunciado)+'|'+Object.values(q.alternativas).map(norm).join('|')+'|'+q.gabarito;

/* Acha todos os objetos JSON dentro de um texto qualquer (com conversa em volta). */
function extrairJSON(texto){
  const blocos=[], falhas=[];
  let ini=-1, prof=0, emTexto=false, esc=false;
  for(let i=0;i<texto.length;i++){
    const c=texto[i];
    if(emTexto){ if(esc) esc=false; else if(c==='\\') esc=true; else if(c==='"') emTexto=false; continue; }
    if(c==='"' && prof) emTexto=true;
    else if(c==='{'){ if(!prof) ini=i; prof++; }
    else if(c==='}' && prof){ if(!--prof){
      const t=texto.slice(ini,i+1);
      try{ const o=JSON.parse(t.replace(/,\s*([}\]])/g,'$1')); if(o.questoes) blocos.push(o); }
      catch(e){ if(/"questoes"/.test(t)) falhas.push(e.message); }
    } }
  }
  if(prof && /"questoes"/.test(texto.slice(ini))) falhas.push('bloco incompleto (texto cortado)');
  return {blocos,falhas};
}

function validar(q){
  const assunto=String(q.assunto??'').trim().toUpperCase();
  if(!ASSUNTOS[assunto]) return 'assunto desconhecido: '+(assunto||'vazio');
  if(!String(q.enunciado??'').trim()) return 'sem enunciado';
  const alts={};
  for(const [k,v] of Object.entries(q.alternativas||{})) if(String(v??'').trim()) alts[k.trim().toUpperCase()]=String(v).trim();
  // certo/errado vira sempre C = Certo, E = Errado
  const vals=Object.values(alts).map(norm).sort().join(' ');
  const ce=vals==='certo errado';
  if(ce){ Object.keys(alts).forEach(k=>delete alts[k]); alts.C='Certo'; alts.E='Errado'; }
  const letras=Object.keys(alts).sort().join('');
  if(!ce && letras!=='ABCD' && letras!=='ABCDE') return 'precisa ter alternativas A–D, A–E ou Certo/Errado';
  let gab=String(q.gabarito??'').trim().toUpperCase();
  if(ce && (gab==='CERTO'||gab==='ERRADO')) gab=gab[0];
  if(!alts[gab]) return 'gabarito inválido: '+(gab||'vazio');
  return {codigo:q.codigo?String(q.codigo).trim():null, assunto, banca:String(q.banca??'').trim(), ano:Number(q.ano)||null,
    orgao:q.orgao??null, cargo:q.cargo??null, numero:q.numero??null, enunciado:String(q.enunciado).trim(),
    alternativas:Object.fromEntries([...letras].map(l=>[l,alts[l]])), gabarito:gab,
    desatualizada:!!q.desatualizada, alerta:q.alerta||null};
}

/* Nome do caderno: o campo "caderno"; se o Windows trocou sinais por "_", reconstrói. */
function nomeCaderno(bloco, alvos){
  const nome=String(bloco.caderno||'').trim();
  if(nome && !nome.includes('_')) return nome;
  if(!nome || alvos.length!==1 || !ASSUNTOS[alvos[0]]) return nome.replace(/_/g,' ') || 'Caderno sem nome';
  const sufixo=nome.split(/·|\s-\s| _ /).pop().replace(/_/g,'/').trim();
  const a=ASSUNTOS[alvos[0]];
  return ['IMA',a.nome,sufixo].join(' · ');
}

async function importarQuestoes(textos){
  const rel={importadas:0,existentes:0,recusadas:[],faltam:[],cadernos:new Set()};
  const blocos=[];
  for(const [origem,texto] of textos){
    const r=extrairJSON(texto);
    r.blocos.forEach(b=>b._arquivo=origem);
    blocos.push(...r.blocos);
    r.falhas.forEach(f=>rel.recusadas.push(`${origem}: JSON ilegível (${f})`));
    if(!r.blocos.length && !r.falhas.length) rel.recusadas.push(`${origem}: nenhum bloco de questões`);
  }
  const questoes=new Map((await todos('questoes')).map(q=>[q.id,q]));
  const excluidas=new Set((await pegar('config','excluidas'))?.valor||[]);   // questões que o usuário apagou não voltam
  const porCodigo=new Map(), porProva=new Map(), porTexto=new Map();
  const indexar=q=>{ (q.codigos||[]).forEach(c=>porCodigo.set(c,q.id)); if(chaveProva(q)) porProva.set(chaveProva(q),q.id); porTexto.set(chaveTexto(q),q.id); };
  questoes.forEach(indexar);
  const cadernos=new Map((await todos('cadernos')).map(c=>[c.id,c]));
  const novas=[], tocados=new Set(), apelidos=[];
  const nLote=b=>String(b.lote||'1/1').split('/').map(Number);
  blocos.sort((a,b)=>(nLote(a)[0]||1)-(nLote(b)[0]||1));
  for(const b of blocos){
    // v2 usa os mesmos códigos com outro significado: só o v3 entra
    if(b.formato!=='ima-questoes-v3'){ rel.recusadas.push(`${b.caderno||'Bloco sem nome'}: converta este arquivo antes (formato ${b.formato||'não informado'}; o app só aceita ima-questoes-v3)`); continue; }
    const alvos=[].concat(b.assunto_alvo||[]).map(s=>String(s).trim().toUpperCase()).filter(Boolean);
    const nome=nomeCaderno(b,alvos);
    const cid=hash(norm(nome)+'|'+[...alvos].sort().join(','));
    const [lote=1,total=1]=nLote(b);
    const cad=cadernos.get(cid)||{id:cid,nome,alvos,itens:[],lotes:[],totalLotes:1,criado:Date.now()};
    let usados=0;
    (b.questoes||[]).forEach((orig,i)=>{
      const q=validar(orig);
      if(typeof q==='string'){ rel.recusadas.push(`${nome}, questão ${orig.ordem??i+1}: ${q}`); return; }
      if(q.codigo && excluidas.has(q.codigo)) return;
      let id = q.codigo && porCodigo.get(q.codigo);
      for(const cand of [chaveProva(q)&&porProva.get(chaveProva(q)), porTexto.get(chaveTexto(q))]){
        if(id || !cand) continue;
        const o=questoes.get(cand);
        // dois códigos diferentes com textos diferentes são questões diferentes
        if(q.codigo && o.codigos?.length && norm(o.enunciado)!==norm(q.enunciado)) continue;
        id=cand;
      }
      if(id){
        rel.existentes++;
        const o=questoes.get(id);
        if(q.codigo && !(o.codigos||=[]).includes(q.codigo)){ o.codigos.push(q.codigo); indexar(o); novas.push(o); }
        if(q.codigo && q.codigo!==id) apelidos.push([q.codigo,id]);
      }else{
        id=q.codigo || 'k'+hash(chaveProva(q) || chaveTexto(q));
        while(questoes.has(id)) id+='x';
        const o={...q,id,codigos:q.codigo?[q.codigo]:[]};
        delete o.codigo;
        questoes.set(id,o); indexar(o); novas.push(o); rel.importadas++;
      }
      if(!cad.itens.some(x=>x.qid===id)) cad.itens.push({qid:id,lote,ordem:Number(orig.ordem)||i+1});
      usados++;
    });
    if(!usados) continue;
    if(!cad.lotes.includes(lote)) cad.lotes.push(lote);
    (cad.arqs||={})[lote]={arquivo:b._arquivo,em:Date.now()};
    cad.totalLotes=Math.max(cad.totalLotes,total||1);
    cadernos.set(cid,cad); tocados.add(cid);
  }
  // resumo que chegou antes, ligado ao código da repetida, passa para a questão que ficou
  const resumos=new Map((await todos('resumos')).map(r=>[r.qid,r])), mover=[];
  for(const [codigo,id] of apelidos){ const r=resumos.get(codigo);
    if(r && !resumos.has(id)){ resumos.set(id,r); resumos.delete(codigo); mover.push(['resumos',{...r,qid:id}],['resumos',codigo,true]); } }
  await transacao([...novas.map(q=>['questoes',q]), ...[...tocados].map(c=>['cadernos',cadernos.get(c)]), ...mover]);
  tocados.forEach(id=>{
    const c=cadernos.get(id); rel.cadernos.add(c.nome);
    const falta=Array.from({length:c.totalLotes},(_,i)=>i+1).filter(n=>!c.lotes.includes(n));
    if(falta.length) rel.faltam.push(`${c.nome}: falta o lote ${falta.map(n=>n+'/'+c.totalLotes).join(', ')}`);
  });
  return rel;
}

/* ===== Resumos ===== */
const CAB_RESUMO=/^\s*(?:#+\s*)?\*{0,2}\s*(?:Quest[ãa]o\s*\d*\s*)?\[\s*([^\]]+?)\s*\]\s*[-–—−:]\s*Gabarito\s*:?\s*\*{0,2}\s*(Certo|Errado|[A-E])\b.*$/i;
function lerResumos(texto){
  const lista=[]; let atual=null, contexto='';
  for(const linha of texto.replace(/\r/g,'').split('\n')){
    const m=linha.match(CAB_RESUMO), c=linha.match(/^\s*(?:#+\s*)?\*{0,2}(ASSUNTO|CADERNO)\s*:\s*(.+?)\*{0,2}\s*$/i);
    if(m){ atual={qid:m[1],gabarito:m[2][0].toUpperCase(),contexto,linhas:[]}; lista.push(atual); }
    else if(c){ contexto=c[2].trim(); atual=null; }
    else if(atual && !/^\s*-{3,}\s*$/.test(linha)) atual.linhas.push(linha);
  }
  return lista.map(({linhas,...r})=>{
    const texto=linhas.join('\n').trim();
    const tema=(texto.match(/^\s*\*\*(.+?)\*\*\s*$/m)||[])[1]||'';
    return {...r,texto,tema};
  }).filter(r=>r.texto);
}
async function importarResumos(textos){
  const rel={ligados:0,semQuestao:0,repetidos:0,divergentes:[]};
  const questoes=await todos('questoes');
  const porId=new Map(); questoes.forEach(q=>{ porId.set(q.id,q); (q.codigos||[]).forEach(c=>porId.set(c,q)); });
  const atuais=new Map((await todos('resumos')).map(r=>[r.qid,r]));
  const gravarR=new Map();
  for(const [,texto] of textos) for(const r of lerResumos(texto)){
    const q=porId.get(r.qid);
    if(q) r.qid=q.id;
    if(atuais.get(r.qid)?.texto===r.texto){ rel.repetidos++; continue; }
    atuais.set(r.qid,r); gravarR.set(r.qid,r);
    if(!q) rel.semQuestao++; else { rel.ligados++; if(q.gabarito!==r.gabarito) rel.divergentes.push(q.id); }
  }
  await transacao([...gravarR.values()].map(r=>['resumos',r]));
  return rel;
}
async function importarTexto(textos){
  const js=textos.filter(([,t])=>/"questoes"/.test(t));
  const md=textos.filter(([,t])=>t.split('\n').some(l=>CAB_RESUMO.test(l)));
  const rq=js.length?await importarQuestoes(js):null;
  const rr=md.length?await importarResumos(md):null;
  const nada=textos.filter(t=>!js.includes(t)&&!md.includes(t)).map(t=>t[0]);
  return {rq,rr,nada};
}
