(function(){
'use strict';

/* ---------- utilidades ---------- */
const pad = n => String(n).padStart(2,'0');
const dstr = d => d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parseD = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y,m-1,d); };
const WD = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
const WDL = ['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];
const fmtLong = s => { const d = parseD(s); return WDL[d.getDay()]+', '+pad(d.getDate())+'/'+pad(d.getMonth()+1); };
const fmtShort = s => { const d = parseD(s); return pad(d.getDate())+'/'+pad(d.getMonth()+1); };
const toMin = t => { const [h,m] = String(t||'0:0').split(':').map(Number); return h*60+(m||0); };
const toHM = m => pad(Math.floor(m/60))+':'+pad(m%60);
const today = () => dstr(new Date());
const addDays = (s,n) => { const d = parseD(s); d.setDate(d.getDate()+n); return dstr(d); };
const money = v => (Number(v)||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone = o => JSON.parse(JSON.stringify(o));
const uid = p => (p||'id')+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const digits = s => String(s||'').replace(/\D/g,'');
const waNum = s => { let d = digits(s); if(!d) return ''; if(d.length===10||d.length===11) d = '55'+d; return d; };
const waLink = (phone,text) => { const n = waNum(phone); return n ? 'https://wa.me/'+n+'?text='+encodeURIComponent(text) : ''; };
const daysBetween = (a,b) => Math.round((parseD(b)-parseD(a))/86400000);
const firstName = n => String(n||'').trim().split(/\s+/)[0] || '';
const initials = n => String(n||'?').trim().split(/\s+/).slice(0,2).map(w=>w[0]||'').join('').toUpperCase() || '?';

const STATUS = {
  agendado:['Agendado','#2E2A25','#E6D9C6'],
  confirmado:['Confirmado','#1F3326','#8FD3A4'],
  concluido:['Concluído','#26292E','#B8C4D6'],
  faltou:['Faltou','#3A1F1C','#F2A193'],
  cancelado:['Cancelado','#262320','#9A9187']
};
const badge = st => { const s = STATUS[st]||STATUS.agendado; return '<span class="badge" style="background:'+s[1]+';color:'+s[2]+'">'+s[0]+'</span>'; };

function defaultHours(){
  const h = [];
  for(let i=0;i<7;i++){
    h.push({open: i>=2 && i<=6, start: i===6?'08:00':'09:00', end: i===6?'17:00':'19:00', lunch: i!==6, ls:'12:00', le:'13:00'});
  }
  return h;
}

const DEFAULT_TPL = {
  confirmacao: 'Olá, {nome}! Seu horário na {barbearia} está confirmado:\n{servico}{com_profissional}\n{data} às {hora}\n{endereco}\n\nSe precisar remarcar, é só responder esta mensagem.',
  lembrete: 'Olá, {nome}! Passando para lembrar do seu horário na {barbearia}: {servico}{com_profissional}, {data} às {hora}.\n\nResponda 1 para confirmar ou 2 para remarcar.',
  obrigado: 'Obrigado pela visita, {nome}! Foi um prazer te atender na {barbearia}. Quando quiser voltar, é só chamar aqui.',
  retorno: 'E aí, {nome}! Já faz {dias} dias do seu último atendimento na {barbearia}. Bora deixar o visual em dia? Me fala o melhor dia que eu reservo um horário pra você.',
  remarcacao: 'Olá, {nome}! Seu horário na {barbearia} foi remarcado para {data} às {hora} ({servico}{com_profissional}). Qualquer dúvida, é só chamar.',
  cancelamento: 'Olá, {nome}. Seu horário de {data} às {hora} na {barbearia} foi cancelado. Quando quiser marcar de novo, é só responder esta mensagem.',
  aniversario: 'Feliz aniversário, {nome}! A equipe da {barbearia} te deseja um dia incrível. Para comemorar, seu próximo corte este mês tem um desconto especial. É só agendar!',
  vaga: 'Oi, {nome}! Abriu um horário na {barbearia} para {data} ({periodo}). Quer que eu reserve para você? Responda rápido, a vaga é de quem chamar primeiro.',
  lembrete_hora: 'Oi, {nome}! Seu horário na {barbearia} é hoje às {hora} ({servico}{com_profissional}). Já estamos te esperando!',
  cobranca: 'Olá, {nome}! Passando para lembrar que a mensalidade do {plano} ({valor}) referente a {mes} vence em {vencimento}. Você pode pagar por Pix ou aqui na barbearia. Obrigado!',
  cobranca_vencida: 'Olá, {nome}! A mensalidade do {plano} ({valor}) referente a {mes} venceu em {vencimento} e está {atraso} dia(s) em atraso. Consegue acertar hoje por Pix ou aqui na barbearia? Obrigado!'
};
const OLD_COBRANCA = 'Olá, {nome}! A mensalidade do {plano} referente a {mes} ({valor}) está em aberto. Você pode pagar por Pix ou aqui na barbearia. Obrigado!';
const TPL_LABELS = {confirmacao:'Confirmação do agendamento', lembrete:'Lembrete 1 dia antes', lembrete_hora:'Lembrete perto do horário', obrigado:'Agradecimento após o corte', remarcacao:'Remarcação', cancelamento:'Cancelamento', retorno:'Chamar de volta', aniversario:'Aniversário', vaga:'Vaga da lista de espera', cobranca:'Clube: aguardando pagamento', cobranca_vencida:'Clube: mensalidade vencida'};
const TPL_EXTRA = {retorno:'Use {dias} para os dias desde o último corte.', vaga:'Use {data} e {periodo} (manhã, tarde, noite ou qualquer horário).', cobranca:'Use {plano}, {valor}, {mes} e {vencimento}.', cobranca_vencida:'Use {plano}, {valor}, {mes}, {vencimento} e {atraso} (dias em atraso).', aniversario:'Use {nome} e {barbearia}.'};
const DEFAULT_AUTO = {confirm:true, done:true, tolerance:15, thanks:true, remindDay:true, remindHour:true, hourBefore:1};
const DEFAULT_BILL = {dueDay:10, before:3, notifyWaiting:true, notifyLate:true, repeat:3, blockAfter:0};
const TPL_VARS = ['nome','servico','data','hora','profissional','barbearia','endereco','valor'];
const MESES = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const monthKey = s => String(s).slice(0,7);
const monthLabel = k => { const [y,m] = k.split('-').map(Number); return MESES[m-1]+'/'+y; };
const PERIODS = {manha:'manhã', tarde:'tarde', noite:'noite', qualquer:'qualquer horário'};
const periodOf = t => { const m = toMin(t); return m<12*60 ? 'manha' : (m<18*60 ? 'tarde' : 'noite'); };
function normalize(cfg){
  if(!cfg) return cfg;
  const c = clone(cfg);
  c.shop = Object.assign({name:'',phone:'',address:'',cep:'',street:'',number:'',complement:'',district:'',city:'',uf:''}, c.shop||{});
  c.templates = Object.assign({}, DEFAULT_TPL, c.templates||{});
  Object.keys(DEFAULT_TPL).forEach(k => { if(!String(c.templates[k]||'').trim()) c.templates[k] = DEFAULT_TPL[k]; });
  c.services = c.services || []; c.staff = c.staff || []; c.hours = c.hours || defaultHours();
  c.combos = c.combos || []; c.fixedClients = c.fixedClients || [];
  c.blocks = c.blocks || []; c.plans = c.plans || []; c.subs = c.subs || [];
  if(c.stepV!==2){ if(c.step==null || Number(c.step)===30) c.step = 'auto'; c.stepV = 2; }
  if(c.cancelDays==null) c.cancelDays = 1;
  c.bill = Object.assign({}, DEFAULT_BILL, c.bill||{});
  c.bdaySent = c.bdaySent || {};
  c.auto = Object.assign({}, DEFAULT_AUTO, c.auto||{});
  if(c.templates.cobranca===OLD_COBRANCA) c.templates.cobranca = DEFAULT_TPL.cobranca;
  if(c.allowClientChange==null) c.allowClientChange = true;
  c.staff.forEach(s => { if(!Array.isArray(s.offDays)) s.offDays = []; });
  return c;
}
const SETTINGS_KEYS = ['shop','team','staff','services','hours','step','returnDays','templates','cancelDays','allowClientChange','bill','auto'];
function parseBday(v){
  const s = String(v||'').trim(); if(!s) return '';
  const mm = s.match(/^(\d{1,2})\s*[\/\-.]\s*(\d{1,2})$/) || (digits(s).length===4 ? [0, digits(s).slice(0,2), digits(s).slice(2)] : null);
  const dd = mm ? Number(mm[1]) : 0, mo = mm ? Number(mm[2]) : 0;
  if(!mm || dd<1 || dd>31 || mo<1 || mo>12) return null;
  return pad(dd)+'/'+pad(mo);
}
function fullAddress(shop){
  if(!shop) return '';
  if(shop.street){
    const a = shop.street + (shop.number?', '+shop.number:'') + (shop.complement?' - '+shop.complement:'');
    const tail = [shop.district, [shop.city, shop.uf].filter(Boolean).join('/')].filter(Boolean).join(', ');
    return a + (tail?' - '+tail:'');
  }
  return shop.address || '';
}
function fillTpl(t, vars){
  return String(t||'').replace(/\{(\w+)\}/g, (m,k) => Object.prototype.hasOwnProperty.call(vars,k) ? vars[k] : m).replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim();
}
const normPhone = p => { let d = digits(p); if((d.length===12||d.length===13) && d.indexOf('55')===0) d = d.slice(2); return d; };
const S = {
  ready:false, config:null, bookings:[], waitlist:[], view:'agenda', date:today(), staffFilter:'all', armed:'',
  storage:'memory', draft:null, modal:null, bk:null, clientSearch:'', wipeArmed:false, cloudNote:''
};

/* ---------- armazenamento ---------- */
const LS_KEY = 'barbearia-prototipo-v1';
let lsOK = false;
try{ localStorage.setItem(LS_KEY+'-t','1'); localStorage.removeItem(LS_KEY+'-t'); lsOK = true; }catch(e){ lsOK = false; }
function lsLoad(){ if(!lsOK) return null; try{ const r = localStorage.getItem(LS_KEY); return r ? JSON.parse(r) : null; }catch(e){ return null; } }
function lsSave(){ if(!lsOK) return; try{ localStorage.setItem(LS_KEY, JSON.stringify({config:S.config, bookings:S.bookings, waitlist:S.waitlist})); }catch(e){} }
const localData = lsLoad();

let db = null;
function fallbackLocal(){
  if(S.ready) return;
  S.storage = lsOK ? 'local' : 'memory';
  if(localData && localData.config){ S.config = normalize(localData.config); S.bookings = localData.bookings || []; S.waitlist = localData.waitlist || []; }
  S.ready = true; applyHash(); render();
}
async function migrateToCloud(cfg, list, wl){
  try{
    await db.doc('app/config').set(cfg);
    for(const b of (list||[])){ await db.doc('bookings/'+b.id).set(b); }
    for(const w of (wl||[])){ await db.doc('waitlist/'+w.id).set(w); }
  }catch(e){}
}
async function initDb(){
  let d = null;
  try{ if(window.claude && typeof window.claude.use === 'function') d = await window.claude.use('db'); }catch(e){ d = null; }
  if(!d){ fallbackLocal(); return; }
  db = d;
  let gotCfg = false, migrated = false;
  const timer = setTimeout(() => { if(!gotCfg){ S.cloudNote = 'Os dados da nuvem ainda não carregaram. Verifique a conexão.'; fallbackLocal(); render(); } }, 10000);
  db.doc('app/config').onSnapshot(snap => {
    if(snap.metadata.fromCache && !snap.exists) return;
    if(!snap.metadata.fromCache){ clearTimeout(timer); S.cloudNote=''; }
    gotCfg = true;
    if(snap.exists){
      S.config = normalize(snap.data());
    } else if(!snap.metadata.fromCache){
      const src = S.config || (localData && localData.config);
      if(src && !migrated){ migrated = true; const list = S.bookings.length ? S.bookings : ((localData && localData.bookings) || []); const wl = S.waitlist.length ? S.waitlist : ((localData && localData.waitlist) || []); S.config = normalize(src); S.bookings = list; S.waitlist = wl; migrateToCloud(S.config, list, wl); }
      else if(!src){ S.config = null; }
    }
    S.storage = 'cloud';
    if(!S.ready){ S.ready = true; applyHash(); }
    render();
  }, err => { clearTimeout(timer); db = null; S.storage = lsOK?'local':'memory'; fallbackLocal(); render(); });
  db.collection('bookings').onSnapshot(snap => {
    S.bookings = snap.docs.map(x => Object.assign({}, x.data(), {id:x.id}));
    render();
  }, err => {});
  db.collection('waitlist').onSnapshot(snap => {
    S.waitlist = snap.docs.map(x => Object.assign({}, x.data(), {id:x.id}));
    render();
  }, err => {});
}
function cloud(){ return db && S.storage === 'cloud'; }
async function writeErr(e){ toast(e && e.code==='quota_exceeded' ? 'Limite de dados atingido. Apague agendamentos antigos.' : 'Não foi possível salvar. Tente de novo.'); }
async function saveConfig(cfg){
  cfg = normalize(cfg); S.config = cfg; render();
  if(cloud()){ try{ await db.doc('app/config').set(cfg); }catch(e){ writeErr(e); } } else lsSave();
}
async function saveBooking(b){
  const i = S.bookings.findIndex(x => x.id===b.id);
  if(i>=0) S.bookings[i] = b; else S.bookings.push(b);
  render();
  if(cloud()){ try{ await db.doc('bookings/'+b.id).set(b); }catch(e){ writeErr(e); } } else lsSave();
}
async function deleteBooking(id){
  S.bookings = S.bookings.filter(x => x.id!==id); render();
  if(cloud()){ try{ await db.doc('bookings/'+id).delete(); }catch(e){ writeErr(e); } } else lsSave();
}
async function saveWait(w){
  const i = S.waitlist.findIndex(x => x.id===w.id);
  if(i>=0) S.waitlist[i] = w; else S.waitlist.push(w);
  render();
  if(cloud()){ try{ await db.doc('waitlist/'+w.id).set(w); }catch(e){ writeErr(e); } } else lsSave();
}
async function deleteWait(id){
  S.waitlist = S.waitlist.filter(x => x.id!==id); render();
  if(cloud()){ try{ await db.doc('waitlist/'+id).delete(); }catch(e){ writeErr(e); } } else lsSave();
}
function updateConfig(fn){ const cfg = clone(S.config); fn(cfg); return saveConfig(cfg); }
async function wipeBookings(){
  const ids = S.bookings.map(b => b.id);
  S.bookings = []; render();
  if(cloud()){ for(const id of ids){ try{ await db.doc('bookings/'+id).delete(); }catch(e){} } } else lsSave();
  toast('Agendamentos apagados');
}

/* ---------- regras de agenda ---------- */
function activeStaff(cfg){
  const c = cfg || S.config; if(!c) return [];
  const list = (c.staff||[]).filter(s => s.active!==false && s.name);
  return c.team ? list : list.filter(s => s.id==='owner');
}
function staffName(id){ const s = (S.config.staff||[]).find(x => x.id===id); return s ? s.name : '—'; }
function blocksOn(date, staffId){
  return (S.config.blocks||[]).filter(k => date>=k.from && date<=(k.to||k.from) && (k.staffId==='all' || !staffId || staffId==='all' || k.staffId===staffId));
}
function isOffDay(date, staffId){
  const s = (S.config.staff||[]).find(x => x.id===staffId);
  return !!(S.config.team && s && (s.offDays||[]).indexOf(parseD(date).getDay())>=0);
}
function isBlocked(date,a,b,staffId){
  if(isOffDay(date, staffId)) return true;
  return blocksOn(date, staffId).some(k => k.staffId==='all' || k.staffId===staffId ? (k.allDay || (toMin(k.start)<b && toMin(k.end)>a)) : false);
}
function dayClosedFor(date, ids){
  const h = S.config.hours[parseD(date).getDay()];
  if(!h || !h.open) return true;
  return ids.every(id => isOffDay(date,id) || blocksOn(date,id).some(k => (k.staffId==='all'||k.staffId===id) && k.allDay));
}
function isFree(date,a,b,staffId,ignoreId){
  if(isBlocked(date,a,b,staffId)) return false;
  return !S.bookings.some(k => k.date===date && k.staffId===staffId && k.status!=='cancelado' && k.id!==ignoreId && toMin(k.start)<b && toMin(k.end)>a);
}
function hasBookingConflict(date,a,b,staffId,ignoreId){
  return S.bookings.some(k => k.date===date && k.staffId===staffId && k.status!=='cancelado' && k.id!==ignoreId && toMin(k.start)<b && toMin(k.end)>a);
}
function stepFor(dur){
  const c = S.config;
  return c.step==='auto' ? Math.max(5, Number(dur)||30) : (Number(c.step)||30);
}
function freeSlots(date, dur, staffId, ignoreId){
  const c = S.config; const h = c.hours[parseD(date).getDay()];
  if(!h || !h.open) return [];
  const st = toMin(h.start), en = toMin(h.end);
  const step = stepFor(dur);
  const ids = staffId==='any' ? activeStaff().map(s => s.id) : [staffId];
  const now = new Date(); const isToday = date===dstr(now); const nowMin = now.getHours()*60+now.getMinutes();
  const out = [];
  let t = st;
  while(t+dur<=en){
    if(h.lunch){
      const ls = toMin(h.ls), le = toMin(h.le);
      if(t<le && t+dur>ls){ t = le>t ? le : t+step; continue; }
    }
    if(!(isToday && t<=nowMin)){
      const free = ids.filter(id => isFree(date,t,t+dur,id,ignoreId));
      if(free.length) out.push({t:toHM(t), staff:free[0]});
    }
    t += step;
  }
  return out;
}

/* ---------- clientes fixos e combos ---------- */
function fixedByPhone(phone){
  const d = normPhone(phone); if(d.length<10) return null;
  return (S.config.fixedClients||[]).find(f => normPhone(f.phone)===d) || null;
}
function combosFor(fixed){
  return []; // combos exclusivos foram substituídos pelo Clube de assinatura
  if(!fixed) return [];
  return (S.config.combos||[]).filter(k => k.scope!=='some' || (k.clientIds||[]).indexOf(fixed.id)>=0);
}
function comboDesc(k){
  return (k.items||[]).map(id => (S.config.services.find(s => s.id===id)||{}).name).filter(Boolean).join(' + ');
}
/* ---------- clube de assinatura ---------- */
function subFor(fixed){ if(!fixed) return null; return (S.config.subs||[]).find(s => s.clientId===fixed.id && s.active!==false) || null; }
function planOf(sub){ return sub ? (S.config.plans||[]).find(p => p.id===sub.planId) || null : null; }
function planUsed(sub, month, ignoreId){ return S.bookings.filter(b => b.subId===sub.id && monthKey(b.date)===month && b.status!=='cancelado' && b.id!==ignoreId).length; }
function planPaid(b){ const sub = (S.config.subs||[]).find(x => x.id===b.subId); return !!(sub && sub.paid && sub.paid[monthKey(b.date)]); }
function planLeft(sub, month, ignoreId){ const p = planOf(sub); return p ? Math.max(0, (Number(p.uses)||4) - planUsed(sub, month, ignoreId)) : 0; }
function planOffers(fixed){
  const sub = subFor(fixed), p = planOf(sub); if(!p) return [];
  return (p.serviceIds||[]).map(id => { const s = S.config.services.find(x => x.id===id);
    return s ? {kind:'plan', id:'plan:'+sub.id+':'+s.id, name:s.name, dur:s.dur, price:0, subId:sub.id, planName:p.name} : null; }).filter(Boolean);
}
function findOffer(id){
  const c = S.config;
  if(String(id||'').indexOf('plan:')===0){
    const parts = id.split(':'); const sub = (c.subs||[]).find(x => x.id===parts[1]); const p = planOf(sub);
    const s = c.services.find(x => x.id===parts[2]);
    return (sub && p && s) ? {kind:'plan', id:id, name:s.name, dur:s.dur, price:0, subId:sub.id, planName:p.name} : null;
  }
  const s = c.services.find(x => x.id===id); if(s) return Object.assign({kind:'service'}, s);
  const k = (c.combos||[]).find(x => x.id===id); return k ? Object.assign({kind:'combo'}, k) : null;
}
function offerError(offer, phone, date, ignoreId){
  if(!offer) return 'Escolha um serviço.';
  const fx = fixedByPhone(phone);
  if(offer.kind==='plan'){
    const sub = subFor(fx);
    if(!sub || sub.id!==offer.subId) return 'Esse serviço pelo plano é só para o assinante do clube.';
    if(subBlocked(sub)) return 'O uso do clube está pausado porque a mensalidade está em atraso. Fale com a barbearia.';
    if(date && planLeft(sub, monthKey(date), ignoreId)<=0) return 'Os usos do plano em '+monthLabel(monthKey(date))+' já acabaram.';
  }
  return '';
}

/* ---------- mensagens ---------- */
function tplFill(kind, vars){
  const c = S.config;
  return fillTpl(c.templates[kind], Object.assign({barbearia:c.shop.name, endereco:fullAddress(c.shop), nome:'', servico:'', data:'', hora:'', profissional:'', com_profissional:'', valor:'', dias:'', periodo:'', plano:'', mes:'', vencimento:'', atraso:''}, vars));
}
function msgFor(kind, b){
  const c = S.config;
  return tplFill(kind, {
    nome: firstName(b.clientName), servico: b.serviceName,
    profissional: b.staffName||'', com_profissional: (c.team && b.staffName) ? ' com '+b.staffName : '',
    data: fmtLong(b.date), hora: b.start, valor: money(b.price)
  });
}
function retornoMsg(name, dias){ return tplFill('retorno', {nome:firstName(name), dias:dias}); }
function waBtn(phone, text, label, extra){ const l = waLink(phone, text); return l ? '<a class="btn btn-sm btn-primary" href="'+esc(l)+'" target="_blank" rel="noopener"'+(extra?' '+extra:'')+'>'+waIcon()+' '+esc(label)+'</a>' : '<span class="muted tiny">Sem WhatsApp</span>'; }
function bdayToday(f){ if(!f.birthday) return false; const t = parseD(today()); return f.birthday===pad(t.getDate())+'/'+pad(t.getMonth()+1); }
function bdayMonth(f){ if(!f.birthday) return false; return Number(f.birthday.split('/')[1])===parseD(today()).getMonth()+1; }
function canClientChange(b){
  const c = S.config; if(!c.allowClientChange) return false;
  if(b.status!=='agendado' && b.status!=='confirmado') return false;
  const need = Math.max(0, Number(c.cancelDays)||0);
  if(need===0){ const when = parseD(b.date); when.setHours(0, toMin(b.start), 0, 0); return when > new Date(); }
  return daysBetween(today(), b.date) >= need;
}
function prazoTxt(){
  const n = Math.max(0, Number(S.config.cancelDays)||0);
  return n===0 ? 'até o horário marcado' : (n===1 ? 'até 1 dia antes' : 'até '+n+' dias antes');
}

/* ---------- aniversários ---------- */
function birthdayPeople(){
  const map = {};
  S.bookings.slice().sort((a,z) => String(a.createdAt||'')<String(z.createdAt||'') ? -1 : 1).forEach(b => {
    const k = normPhone(b.clientPhone); if(k && b.clientBirthday) map[k] = {key:k, name:b.clientName, phone:b.clientPhone, birthday:b.clientBirthday, fixed:false};
  });
  (S.config.fixedClients||[]).forEach(f => {
    const k = normPhone(f.phone); if(!k) return;
    if(f.birthday) map[k] = {key:k, name:f.name, phone:f.phone, birthday:f.birthday, fixed:true, id:f.id};
    else if(map[k]){ map[k].fixed = true; map[k].name = f.name; map[k].id = f.id; }
  });
  return Object.values(map);
}
function bdaySentYear(p){
  const c = S.config;
  return (c.bdaySent||{})[p.key] || (p.id ? ((c.fixedClients.find(f => f.id===p.id)||{}).bdaySent||'') : '');
}
function knownClient(phone){
  const k = normPhone(phone); if(k.length<10) return null;
  const f = fixedByPhone(phone);
  const past = S.bookings.filter(b => normPhone(b.clientPhone)===k).sort((a,z) => String(a.createdAt||'')<String(z.createdAt||'') ? 1 : -1);
  const withBd = past.find(b => b.clientBirthday);
  if(!f && !past.length) return null;
  return {key: f ? 'f'+f.id : 'p'+k, name: f ? f.name : past[0].clientName, birthday: (f && f.birthday) || (withBd && withBd.clientBirthday) || ''};
}

/* ---------- automação da agenda ---------- */
function startDate(b){ const d = parseD(b.date); d.setHours(0, toMin(b.start), 0, 0); return d; }
function endDate(b){ const d = parseD(b.date); d.setHours(0, toMin(b.end||b.start), 0, 0); return d; }
let autoBusy = false;
async function autoAdvance(){
  if(autoBusy || !S.ready || !S.config) return;
  if(S.view==='cliente' || S.view==='config' || S.modal) return;
  const a = S.config.auto, now = new Date(), tol = Math.max(0, Number(a.tolerance)||0) * 60000;
  const changes = [];
  S.bookings.forEach(b => {
    if(b.status!=='agendado' && b.status!=='confirmado') return;
    if(a.done && now >= new Date(endDate(b).getTime()+tol)){
      changes.push(Object.assign({}, b, {status:'concluido', autoStatus:'concluido', concludedAt:now.toISOString(), updatedAt:now.toISOString()}));
    } else if(a.confirm && b.status==='agendado' && now >= startDate(b)){
      changes.push(Object.assign({}, b, {status:'confirmado', autoStatus:'confirmado', updatedAt:now.toISOString()}));
    }
  });
  if(!changes.length) return;
  autoBusy = true;
  try{ for(const nb of changes){ await saveBooking(nb); } } finally { autoBusy = false; }
}
const QUEUE_LABEL = {lembrete:'Lembrete 1 dia antes', lembrete_hora:'Lembrete', obrigado:'Agradecimento'};
function msgQueue(){
  if(!S.config) return [];
  const a = S.config.auto, now = new Date(), out = [];
  const hb = Math.max(0, Number(a.hourBefore)||0) * 3600000;
  S.bookings.forEach(b => {
    if(!waNum(b.clientPhone)) return;
    const sent = b.sent || {}, st = startDate(b).getTime(), en = endDate(b).getTime(), t = now.getTime();
    const active = b.status==='agendado' || b.status==='confirmado';
    if(active && a.remindDay && !sent.lembrete && t >= st-86400000 && t < st-(a.remindHour?hb:0) && !(b.createdAt && new Date(b.createdAt).getTime() > st-86400000))
      out.push({b:b, k:'lembrete', at:st-86400000});
    if(active && a.remindHour && hb>0 && !sent.lembrete_hora && t >= st-hb && t < st)
      out.push({b:b, k:'lembrete_hora', at:st-hb});
    if(b.status==='concluido' && a.thanks && !sent.obrigado && t-en < 2*86400000 && t >= en)
      out.push({b:b, k:'obrigado', at:en});
  });
  return out.sort((x,y) => x.at-y.at);
}
function queueSig(){ return msgQueue().map(q => q.b.id+q.k).join(',') + '|' + S.bookings.map(b => b.id+b.status).join(','); }
function queueMsg(q){ return msgFor(q.k, q.b); }

/* ---------- cobrança do clube ---------- */
function daysInMonth(mk){ const [y,m] = mk.split('-').map(Number); return new Date(y, m, 0).getDate(); }
function subDue(sub, mk){
  const d = mk+'-'+pad(Math.min(Math.max(1, Number(S.config.bill.dueDay)||10), daysInMonth(mk)));
  return (sub.start && monthKey(sub.start)===mk && sub.start>d) ? sub.start : d;
}
function subStatus(sub, mk){
  mk = mk || monthKey(today());
  if(sub.start && monthKey(sub.start)>mk) return {st:'futuro'};
  const due = subDue(sub, mk);
  if(sub.paid && sub.paid[mk]) return {st:'pago', due:due};
  const d = daysBetween(today(), due); const before = Math.max(0, Number(S.config.bill.before)||0);
  if(d>before) return {st:'avencer', due:due, d:d};
  if(d>=0) return {st:'aguardando', due:due, d:d};
  return {st:'vencido', due:due, late:-d};
}
const SUB_ST = {pago:['Pago','#1F3326','#8FD3A4'], avencer:['A vencer','#26292E','#B8C4D6'], aguardando:['Aguardando pagamento','#3A2E1A','#F0BD7A'], vencido:['Vencido','#3A1F1C','#F2A193'], futuro:['Começa depois','#26292E','#B8C4D6']};
function subBadge(s){
  const x = SUB_ST[s.st]; let t = x[0];
  if(s.st==='vencido') t += ' há '+s.late+' dia'+(s.late>1?'s':'');
  if(s.st==='aguardando') t += s.d===0 ? ' · vence hoje' : ' · vence em '+s.d+' dia'+(s.d>1?'s':'');
  if(s.st==='avencer') t += ' · vence '+fmtShort(s.due);
  return '<span class="badge" style="background:'+x[1]+';color:'+x[2]+';white-space:normal">'+t+'</span>';
}
function billMsg(f, p, s, mk){
  return tplFill(s.st==='vencido' ? 'cobranca_vencida' : 'cobranca', {nome:firstName(f.name), plano:p.name, valor:money(p.price), mes:monthLabel(mk), vencimento:fmtShort(s.due||today()), atraso:String(s.late||0)});
}
function billDueToday(sub){
  const c = S.config, mk = monthKey(today()), s = subStatus(sub, mk), log = ((sub.bill||{})[mk]) || {};
  if(s.st==='aguardando') return c.bill.notifyWaiting && !log.aguardando ? s : null;
  if(s.st==='vencido'){
    if(!c.bill.notifyLate) return null;
    if(!log.vencido) return s;
    const rep = Math.max(0, Number(c.bill.repeat)||0);
    return rep>0 && daysBetween(log.vencido, today())>=rep ? s : null;
  }
  return null;
}
function subBlocked(sub){ const n = Math.max(0, Number(S.config.bill.blockAfter)||0); if(!n) return false; const s = subStatus(sub); return s.st==='vencido' && s.late>n; }

/* ---------- navegação ---------- */
function applyHash(){
  const h = location.hash.replace('#','');
  if(h==='agendar'){ if(S.view!=='cliente'){ S.view='cliente'; resetBk(); } }
  else if(S.view==='cliente'){ S.view='agenda'; }
}
window.addEventListener('hashchange', () => { applyHash(); render(); window.scrollTo(0,0); });
function go(v){
  S.view = v; S.modal = null; S.wipeArmed = false;
  if(v==='config'){ S.draft = clone(S.config); S.cepMsg=''; S.cepErr=false; S.lastCep=''; }
  if(v==='cliente'){ resetBk(); if(location.hash!=='#agendar'){ location.hash='agendar'; return; } }
  else if(location.hash){ location.hash=''; }
  render(); window.scrollTo(0,0);
}
function resetBk(){
  const svcs = S.config ? S.config.services : [];
  S.bk = {mode:'novo', serviceId: svcs[0] ? svcs[0].id : null, staffId:'any', date:null, time:null, slotStaff:null, name:'', phone:'', birthday:'', fixedId:null, error:'', done:null,
          waitOpen:false, waitPeriod:'qualquer', waitDone:null, found:false, resched:null, cancelArm:'', msg:''};
}

/* ---------- render ---------- */
function render(){
  const app = document.getElementById('app');
  if(!S.ready){ app.innerHTML = '<div class="wrap"><p class="muted" style="padding:40px 0">Carregando…</p></div>'; return; }
  if(!S.config){ app.innerHTML = S.view==='cliente' ? viewNotReady() : viewOnboarding(); renderModal(); return; }
  if(S.view==='cliente'){ app.innerHTML = viewCliente() + '<div class="wrap" style="max-width:560px">'+creditoBloco()+'</div>'; renderModal(); return; }
  let body = '';
  if(S.view==='agenda') body = viewAgenda();
  else if(S.view==='clientes') body = viewClientes();
  else if(S.view==='clube') body = viewClube();
  else if(S.view==='config') body = viewConfig();
  app.innerHTML = header() + '<main><div class="wrap">'+body+'</div></main>' + (S.view==='config' ? '<div style="height:90px"></div>' : '<div class="wrap">'+creditoBloco()+'</div>') + (S.view==='config' ? saveBar() : '');
  renderModal();
}
function storageLine(){
  const m = {cloud:['#8FD3A4','Dados salvos na sua conta'], local:['#E0A458','Dados salvos só neste navegador'], memory:['#F2A193','Os dados somem ao fechar a página']}[S.storage] || ['#A89F94',''];
  return '<span class="storage"><span class="dot" style="background:'+m[0]+'" aria-hidden="true"></span>'+m[1]+'</span>';
}
function header(){
  const c = S.config;
  const tab = (v,l) => '<button type="button" class="tab" data-act="tab" data-v="'+v+'"'+(S.view===v?' aria-current="page"':'')+'>'+l+'</button>';
  return '<header class="top"><div class="wrap">'+
    '<div class="top-row"><span class="logo" aria-hidden="true">'+esc(initials(c.shop.name))+'</span>'+
    '<div class="shop"><b>'+esc(c.shop.name)+'</b>'+storageLine()+'</div></div>'+
    '<nav class="tabs" aria-label="Seções">'+tab('agenda','Agenda')+tab('clientes','Clientes')+tab('clube','Clube')+tab('config','Ajustes')+
    '<button type="button" class="tab" data-act="tab" data-v="cliente">Página do cliente ↗</button></nav>'+
    '</div></header>';
}

/* ----- onboarding ----- */
function viewOnboarding(){
  return '<main><div class="wrap" style="max-width:520px"><div class="stack" style="padding-top:28px">'+
  '<span class="kicker">Protótipo de teste</span>'+
  '<h1>Vamos configurar sua barbearia</h1>'+
  '<p class="muted" style="margin:0">Leva um minuto. Depois você ajusta serviços, preços e horários em Ajustes.</p>'+
  '<form id="ob" class="card stack" novalidate>'+
  '<div class="field"><label for="ob-shop">Nome da barbearia</label><input id="ob-shop" type="text" placeholder="Ex.: Barbearia do Zé" required></div>'+
  '<div class="field"><label for="ob-name">Seu nome</label><input id="ob-name" type="text" placeholder="Ex.: José"></div>'+
  '<div class="field"><label for="ob-phone">WhatsApp da barbearia (com DDD)</label><input id="ob-phone" type="tel" placeholder="(11) 90000-0000"></div>'+
  '<fieldset style="border:none;padding:0;margin:0" class="stack"><legend class="lbl" style="margin-bottom:6px">Quem atende?</legend>'+
  '<label class="check"><input type="radio" name="ob-team" value="0" checked> Só eu</label>'+
  '<label class="check"><input type="radio" name="ob-team" value="1"> Eu e funcionários (cadastra depois em Ajustes)</label></fieldset>'+
  '<p id="ob-err" class="err" style="margin:0"></p>'+
  '<button type="submit" class="btn btn-primary btn-block">Criar minha agenda</button>'+
  '</form>'+
  '<div class="note">Já vem com serviços e horários de exemplo (Corte, Barba, Corte + Barba; terça a sábado). Troque pelos seus em Ajustes.</div>'+
  '<div class="card stack" style="gap:10px"><b>Só quer conhecer o sistema?</b><span class="muted small">Carregue a Barbearia Navalha, com agenda, clientes fixos, lista de espera e clube de assinatura já preenchidos.</span>'+
  '<button type="button" class="btn btn-block" data-act="loadDemo">Ver com dados de exemplo</button></div>'+
  credito()+
  '</div></div></main>';
}
function creditoBloco(){ return '<footer class="credito"><span>Sistema desenvolvido por <b>Ray Sousa</b></span><a class="btn btn-sm" href="https://raysousa99.github.io/portfolio/" target="_blank" rel="noopener">Ver portfólio →</a></footer>'; }
function credito(){ return '<p class="muted tiny" style="margin:0;text-align:center">Projeto de portfólio desenvolvido por <a href="https://raysousa99.github.io/portfolio/" target="_blank" rel="noopener">Ray Sousa</a></p>'; }
function viewNotReady(){
  return '<main><div class="wrap"><div class="empty"><h2>Agenda ainda não configurada</h2><p>O dono precisa configurar a barbearia primeiro.</p><a class="btn" href="#">Ir para o painel</a></div></div></main>';
}

/* ----- agenda ----- */
function viewAgenda(){
  const c = S.config;
  const staff = activeStaff();
  let list = S.bookings.filter(b => b.date===S.date);
  if(c.team && S.staffFilter!=='all') list = list.filter(b => b.staffId===S.staffFilter);
  list.sort((a,b) => toMin(a.start)-toMin(b.start));
  const valid = list.filter(b => b.status!=='cancelado');
  const conf = valid.filter(b => b.status==='confirmado').length;
  const falt = valid.filter(b => b.status==='faltou').length;
  const prev = valid.filter(b => b.status!=='faltou').reduce((s,b) => s+(Number(b.price)||0),0);
  const isToday = S.date===today();
  let h = '<div class="stack">';
  h += '<div class="row between"><div><span class="muted small">'+(isToday?'Hoje · ':'')+esc(fmtLong(S.date))+'</span><h1>Agenda</h1></div>'+
       '<div class="row" style="gap:8px"><button type="button" class="btn" data-act="newBlock">Bloquear</button><button type="button" class="btn btn-primary" data-act="newBooking">+ Agendamento</button></div></div>';
  const bdays = birthdayPeople().filter(bdayToday);
  if(bdays.length && isToday){
    const yr = today().slice(0,4);
    h += '<div class="note stack" style="gap:8px"><b style="color:var(--text)">Aniversariante'+(bdays.length>1?'s':'')+' de hoje</b>'+bdays.map(p =>
      '<div class="row between"><span>'+esc(p.name)+(p.fixed?' <span class="tag">Fixo</span>':'')+(bdaySentYear(p)===yr?' <span class="tag">Parabéns enviado</span>':'')+'</span>'+
      waBtn(p.phone, tplFill('aniversario',{nome:firstName(p.name)}), 'Enviar parabéns', 'data-mark="bday" data-id="'+esc(p.key)+'"')+'</div>').join('')+'</div>';
  }
  if(isToday){
    const toBill = (c.subs||[]).filter(s => s.active!==false && billDueToday(s));
    if(toBill.length) h += '<div class="note row between"><span><b style="color:var(--text)">'+toBill.length+' cobrança'+(toBill.length>1?'s':'')+' do clube</b> para enviar hoje</span><button type="button" class="btn btn-sm" data-act="tab" data-v="clube">Ver cobranças</button></div>';
  }
  const queue = msgQueue();
  if(queue.length){
    h += '<section class="card stack" style="gap:10px;border-color:#4A3920"><div class="row between"><h2>Mensagens para enviar agora</h2><span class="badge" style="background:#3A2E1A;color:#F0BD7A">'+queue.length+'</span></div>'+
      queue.map(q => '<div class="client-row" style="border-top:1px solid var(--line2);padding-top:10px"><div style="min-width:0;display:flex;flex-direction:column;gap:2px">'+
        '<b>'+esc(q.b.clientName)+'<span class="tag">'+QUEUE_LABEL[q.k]+'</span></b><span class="soft small">'+esc(q.b.serviceName)+' · '+esc(fmtShort(q.b.date))+' às '+esc(q.b.start)+'</span></div>'+
        '<div class="row" style="gap:6px">'+waBtn(q.b.clientPhone, queueMsg(q), 'Enviar', 'data-mark="msg" data-id="'+esc(q.b.id)+'" data-k="'+q.k+'"')+
        '<button type="button" class="btn btn-sm btn-ghost" data-act="skipMsg" data-id="'+esc(q.b.id)+'" data-k="'+q.k+'">Dispensar</button></div></div>').join('')+
      '<p class="muted tiny" style="margin:0">O sistema decide sozinho a hora de cada mensagem (Ajustes › Automação). Com a API do WhatsApp na versão final, elas saem sem precisar tocar em “Enviar”.</p></section>';
  }
  h += '<div class="row"><button type="button" class="btn btn-sm icon-btn" data-act="day" data-d="-1" aria-label="Dia anterior">‹</button>'+
       '<label class="sr" for="agenda-date">Data</label><input id="agenda-date" type="date" value="'+S.date+'" data-change="pickDate" style="width:auto;flex:1;max-width:200px;min-height:36px">'+
       '<button type="button" class="btn btn-sm icon-btn" data-act="day" data-d="1" aria-label="Próximo dia">›</button>'+
       (isToday?'':'<button type="button" class="btn btn-sm" data-act="today">Hoje</button>')+'</div>';
  if(c.team && staff.length>1){
    h += '<div class="row" role="group" aria-label="Filtrar por profissional">'+
      '<button type="button" class="chip" data-act="staffFilter" data-id="all" aria-pressed="'+(S.staffFilter==='all')+'">Todos</button>'+
      staff.map(s => '<button type="button" class="chip" data-act="staffFilter" data-id="'+esc(s.id)+'" aria-pressed="'+(S.staffFilter===s.id)+'">'+esc(s.name)+'</button>').join('')+'</div>';
  }
  h += '<div class="stats">'+
    '<div class="stat"><b>'+valid.length+'</b><span>agendamentos</span></div>'+
    '<div class="stat"><b>'+conf+'</b><span>confirmados</span></div>'+
    '<div class="stat"><b>'+falt+'</b><span>faltas</span></div>'+
    '<div class="stat"><b>'+money(prev)+'</b><span>previsto</span></div></div>';
  const hrs = c.hours[parseD(S.date).getDay()];
  if(!hrs.open) h += '<div class="note">A barbearia está marcada como fechada neste dia. Mude em Ajustes › Horários.</div>';
  const offs = c.team ? activeStaff().filter(s => isOffDay(S.date, s.id)) : [];
  if(offs.length) h += '<div class="note">Folga semanal: '+esc(offs.map(s => s.name).join(', '))+'</div>';
  const dayBlocks = blocksOn(S.date, c.team && S.staffFilter!=='all' ? S.staffFilter : null);
  if(dayBlocks.length) h += '<div class="stack" style="gap:8px">'+dayBlocks.map(blockCard).join('')+'</div>';
  const waits = S.waitlist.filter(w => w.date===S.date && w.status!=='resolvido');
  if(waits.length){
    h += '<section class="card stack" style="gap:10px"><div class="row between"><h2>Lista de espera</h2><span class="badge" style="background:#3A2E1A;color:#F0BD7A">'+waits.length+'</span></div>'+
      waits.map(w => '<div class="client-row" style="border-top:1px solid var(--line2);padding-top:10px"><div style="min-width:0;display:flex;flex-direction:column;gap:2px">'+
        '<b>'+esc(w.name)+(w.status==='avisado'?'<span class="tag">Avisado</span>':'')+'</b><span class="soft small">'+esc(w.serviceName)+' · prefere '+esc(PERIODS[w.period]||'qualquer horário')+(c.team && w.staffId && w.staffId!=='any'?' · com '+esc(staffName(w.staffId)):'')+'</span>'+
        '<span class="muted tiny">'+esc(w.phone)+'</span></div><div class="row" style="gap:6px">'+
        waBtn(w.phone, tplFill('vaga',{nome:firstName(w.name), data:fmtLong(w.date), periodo:PERIODS[w.period]||'qualquer horário'}), 'Avisar vaga', 'data-mark="wait" data-id="'+esc(w.id)+'"')+
        '<button type="button" class="btn btn-sm" data-act="bookWait" data-id="'+esc(w.id)+'">Agendar</button>'+
        '<button type="button" class="btn btn-sm btn-ghost" data-act="rmWait" data-id="'+esc(w.id)+'">'+(S.armed==='w'+w.id?'Confirmar':'Remover')+'</button></div></div>').join('')+
      '</section>';
  }
  if(!list.length){
    h += '<div class="card empty"><p style="margin:0 0 12px">Nenhum agendamento neste dia.</p><button type="button" class="btn" data-act="tab" data-v="cliente">Testar como cliente</button></div>';
  } else {
    h += '<div class="stack" style="gap:10px">'+list.map(bookingCard).join('')+'</div>';
  }
  const upcoming = (c.blocks||[]).filter(k => (k.to||k.from)>=today() && !(S.date>=k.from && S.date<=(k.to||k.from))).sort((a,b) => a.from<b.from?-1:1).slice(0,5);
  if(upcoming.length) h += '<div class="section-title"><h2>Próximas folgas e bloqueios</h2></div><div class="stack" style="gap:8px">'+upcoming.map(blockCard).join('')+'</div>';
  h += '</div>';
  return h;
}
function blockDesc(k){
  const range = k.from===(k.to||k.from) ? fmtLong(k.from) : fmtShort(k.from)+' a '+fmtShort(k.to);
  return range+(k.allDay?' · dia inteiro':' · '+k.start+' às '+k.end);
}
function blockCard(k){
  const who = k.staffId==='all' ? (S.config.team?'Barbearia inteira':'') : staffName(k.staffId);
  return '<article class="card client-row" style="border-style:dashed"><div style="min-width:0;display:flex;flex-direction:column;gap:2px">'+
    '<b>'+esc(k.reason||'Bloqueado')+'</b><span class="soft small">'+esc(blockDesc(k))+(who?' · '+esc(who):'')+'</span></div>'+
    '<button type="button" class="btn btn-sm btn-ghost" data-act="rmBlock" data-id="'+esc(k.id)+'">'+(S.armed==='b'+k.id?'Toque para confirmar':'Remover')+'</button></article>';
}
function bookingCard(b){
  const c = S.config;
  const opts = Object.keys(STATUS).map(k => '<option value="'+k+'"'+(b.status===k?' selected':'')+'>'+STATUS[k][0]+'</option>').join('');
  return '<article class="card'+(b.status==='cancelado'?' cancelled':'')+'"><div class="bk">'+
    '<div class="bk-time"><b>'+esc(b.start)+'</b><span class="muted tiny">até '+esc(b.end)+'</span></div>'+
    '<div class="bk-main"><div class="row between" style="gap:8px"><button type="button" class="bk-name" data-act="edit" data-id="'+esc(b.id)+'">'+esc(b.clientName)+'</button>'+badge(b.status)+'</div>'+
    '<span class="soft small">'+esc(b.serviceName)+(b.serviceKind==='combo'?'<span class="tag">Combo</span>':'')+(b.serviceKind==='plan'?'<span class="tag">Clube</span>':'')+' · '+money(b.price)+(c.team?' · '+esc(b.staffName):'')+'</span>'+
    (fixedByPhone(b.clientPhone)?'<span class="muted tiny">Cliente fixo</span>':'')+
    (b.origin==='cliente'?'<span class="muted tiny">Agendado pelo cliente</span>':'')+
    (b.changedBy==='cliente'?'<span class="muted tiny">'+(b.status==='cancelado'?'Cancelado':'Remarcado')+' pelo cliente</span>':'')+
    (b.autoStatus && b.autoStatus===b.status?'<span class="muted tiny">'+(b.status==='concluido'?'Concluído':'Confirmado')+' automaticamente</span>':'')+
    (b.sent && (b.sent.lembrete||b.sent.lembrete_hora||b.sent.obrigado) ? '<span class="muted tiny">Enviado: '+[b.sent.lembrete&&b.sent.lembrete!=='skip'?'lembrete 1 dia':'', b.sent.lembrete_hora&&b.sent.lembrete_hora!=='skip'?'lembrete do dia':'', b.sent.obrigado&&b.sent.obrigado!=='skip'?'agradecimento':''].filter(Boolean).join(', ')+'</span>' : '')+
    (b.serviceKind==='plan'?'<span class="muted tiny">Pelo clube'+(planPaid(b)?'':' · mensalidade de '+monthLabel(monthKey(b.date))+' pendente')+'</span>':'')+
    '<div class="bk-actions">'+
      '<button type="button" class="btn btn-sm" data-act="msgs" data-id="'+esc(b.id)+'">'+waIcon()+' Mensagem</button>'+
      '<label class="sr" for="st-'+esc(b.id)+'">Status</label><select id="st-'+esc(b.id)+'" data-change="status" data-id="'+esc(b.id)+'">'+opts+'</select>'+
      '<button type="button" class="btn btn-sm btn-ghost" data-act="edit" data-id="'+esc(b.id)+'">Editar</button>'+
    '</div></div></div></article>';
}
function waIcon(){ return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5.2A8.5 8.5 0 1 1 21 12z"></path></svg>'; }

/* ----- clientes ----- */
function clientList(){
  const map = {};
  const t = today();
  S.bookings.forEach(b => {
    const key = normPhone(b.clientPhone) || ('n:'+String(b.clientName||'').toLowerCase().trim());
    if(!map[key]) map[key] = {name:b.clientName, phone:b.clientPhone, total:0, visits:0, faltas:0, last:null, next:null, spent:0};
    const m = map[key];
    if(b.status==='cancelado') return;
    m.total++;
    if(b.status==='concluido'){ m.visits++; m.spent += Number(b.price)||0; if(!m.last || b.date>m.last){ m.last=b.date; m.name=b.clientName; } }
    if(b.status==='faltou') m.faltas++;
    if(b.date>=t && (b.status==='agendado'||b.status==='confirmado')){ if(!m.next || b.date<m.next) m.next = b.date; }
  });
  return Object.values(map).filter(m => m.total>0);
}
function viewClientes(){
  const c = S.config;
  const rd = Number(c.returnDays)||20;
  const t = today();
  const q = S.clientSearch.toLowerCase();
  let list = clientList().filter(m => !q || String(m.name).toLowerCase().includes(q) || digits(m.phone).includes(digits(q)||'@@'));
  list.forEach(m => { m.days = m.last ? daysBetween(m.last,t) : null; m.due = m.days!=null && m.days>=rd && !m.next; });
  list.sort((a,b) => (b.due-a.due) || ((b.days||-1)-(a.days||-1)));
  const due = list.filter(m => m.due).length;
  const hist = {}; clientList().forEach(m => { const k = normPhone(m.phone); if(k) hist[k] = m; });
  let h = '<div class="stack"><h1>Clientes</h1>';
  const bmonth = birthdayPeople().filter(bdayMonth).sort((a,b) => Number(a.birthday.split('/')[0])-Number(b.birthday.split('/')[0]));
  if(bmonth.length){
    const yr = today().slice(0,4);
    h += '<div class="section-title"><h2>Aniversariantes de '+MESES[parseD(today()).getMonth()]+'</h2></div><div class="card stack" style="gap:10px">'+bmonth.map(p =>
      '<div class="client-row"><div style="display:flex;flex-direction:column;gap:2px"><b>'+esc(p.name)+(p.fixed?'<span class="tag">Fixo</span>':'')+(bdayToday(p)?'<span class="tag">Hoje</span>':'')+(bdaySentYear(p)===yr?'<span class="tag">Enviado</span>':'')+'</b><span class="muted small">Dia '+esc(p.birthday)+'</span></div>'+
      waBtn(p.phone, tplFill('aniversario',{nome:firstName(p.name)}), 'Enviar parabéns', 'data-mark="bday" data-id="'+esc(p.key)+'"')+'</div>').join('')+'</div>';
  }

  h += '<div class="section-title"><h2>Clientes fixos</h2><button type="button" class="btn btn-sm btn-primary" data-act="newFixed">+ Cliente fixo</button></div>';
  if(!c.fixedClients.length) h += '<div class="card empty small">Cadastre aqui os clientes que vêm sempre. Só eles podem assinar o Clube.</div>';
  else h += '<div class="stack" style="gap:10px">'+c.fixedClients.slice().sort((a,b) => String(a.name).localeCompare(String(b.name))).map(f => {
    const ks = combosFor(f); const hm = hist[normPhone(f.phone)];
    return '<article class="card client-row"><div style="min-width:0;display:flex;flex-direction:column;gap:2px">'+
      '<b>'+esc(f.name)+'<span class="tag">Fixo</span></b><span class="muted small">'+esc(f.phone)+'</span>'+
      (f.note?'<span class="soft small">'+esc(f.note)+'</span>':'')+
      (f.birthday?'<span class="muted tiny">Aniversário: '+esc(f.birthday)+'</span>':'')+
      (subFor(f)?'<span class="muted tiny">Clube: '+esc((planOf(subFor(f))||{}).name||'')+'</span>':'')+
      (hm && hm.last ? '<span class="muted tiny">Último atendimento: '+fmtShort(hm.last)+'</span>' : '')+'</div>'+
      '<div class="row" style="gap:8px"><button type="button" class="btn btn-sm" data-act="bookFixed" data-id="'+esc(f.id)+'">Agendar</button>'+
      '<button type="button" class="btn btn-sm btn-ghost" data-act="editFixed" data-id="'+esc(f.id)+'">Editar</button></div></article>';
  }).join('')+'</div>';

  h += '<div class="section-title"><h2>Histórico</h2></div><p class="muted small" style="margin:-6px 0 0">Montado automaticamente a partir dos agendamentos.</p>';
  h += '<div class="stats"><div class="stat"><b>'+list.length+'</b><span>clientes</span></div><div class="stat"><b>'+due+'</b><span>para chamar de volta (+'+rd+' dias)</span></div></div>';
  h += '<div class="field"><label for="csearch">Buscar</label><input id="csearch" type="search" placeholder="Nome ou telefone" value="'+esc(S.clientSearch)+'" data-input="csearch"></div>';
  if(!list.length) h += '<div class="card empty">Ainda não há clientes. Eles aparecem aqui depois do primeiro agendamento.</div>';
  else h += '<div class="stack" style="gap:10px">'+list.map(m => {
    const link = m.due ? waLink(m.phone, retornoMsg(m.name, m.days)) : '';
    return '<article class="card client-row"><div style="min-width:0;display:flex;flex-direction:column;gap:2px">'+
      '<b>'+esc(m.name)+(fixedByPhone(m.phone)?'<span class="tag">Fixo</span>':'')+'</b><span class="muted small">'+(m.phone?esc(m.phone):'sem WhatsApp')+'</span>'+
      '<span class="soft small">'+m.visits+' atendimento'+(m.visits===1?'':'s')+(m.faltas?' · '+m.faltas+' falta'+(m.faltas===1?'':'s'):'')+(m.spent?' · '+money(m.spent):'')+'</span>'+
      '<span class="muted tiny">'+(m.next?'Próximo: '+fmtShort(m.next):(m.last?'Último: '+fmtShort(m.last)+' (há '+m.days+' dias)':'Sem atendimento concluído'))+'</span></div>'+
      (m.due ? (link ? '<a class="btn btn-sm btn-primary" href="'+esc(link)+'" target="_blank" rel="noopener">'+waIcon()+' Chamar de volta</a>' : '<span class="muted tiny">Sem WhatsApp</span>') : '')+
      '</article>';
  }).join('')+'</div>';
  h += '<p class="muted tiny" style="margin:0">“Chamar de volta” aparece para quem não volta há '+rd+' dias ou mais e não tem horário marcado. Os atendimentos só contam quando marcados como Concluído.</p>';
  return h+'</div>';
}

/* ----- clube ----- */
function viewClube(){
  const c = S.config;
  const mk = monthKey(today());
  const active = c.subs.filter(s => s.active!==false);
  const revenue = active.reduce((a,s) => a+(Number((planOf(s)||{}).price)||0),0);
  const paid = active.filter(s => s.paid && s.paid[mk]);
  let h = '<div class="stack"><div><h1>Clube de assinatura</h1><p class="muted small" style="margin:4px 0 0">O cliente fixo paga por mês e tem um número de cortes inclusos. Mês atual: '+monthLabel(mk)+'.</p></div>';
  h += '<div class="stats"><div class="stat"><b>'+active.length+'</b><span>assinantes</span></div>'+
    '<div class="stat"><b>'+money(revenue)+'</b><span>receita mensal prevista</span></div>'+
    '<div class="stat"><b>'+paid.length+'/'+active.length+'</b><span>pagaram este mês</span></div>'+
    '<div class="stat"><b>'+active.filter(s => subStatus(s, mk).st==='vencido').length+'</b><span>vencidos</span></div></div>';
  const toBill = active.map(s => ({s:s, st:billDueToday(s), f:c.fixedClients.find(x => x.id===s.clientId), p:planOf(s)})).filter(x => x.st && x.f && x.p);
  if(toBill.length){
    h += '<section class="card stack" style="gap:10px"><div class="row between"><h2>Cobranças para enviar hoje</h2><span class="badge" style="background:#3A2E1A;color:#F0BD7A">'+toBill.length+'</span></div>'+
      toBill.map(x => '<div class="client-row" style="border-top:1px solid var(--line2);padding-top:10px"><div style="min-width:0;display:flex;flex-direction:column;gap:4px"><b>'+esc(x.f.name)+'</b>'+subBadge(x.st)+'</div>'+
        waBtn(x.f.phone, billMsg(x.f, x.p, x.st, mk), 'Enviar cobrança', 'data-mark="bill" data-id="'+esc(x.s.id)+'" data-st="'+x.st.st+'"')+'</div>').join('')+
      '<p class="muted tiny" style="margin:0">A lista segue as regras de Ajustes › Cobrança do clube. Depois de enviar, o cliente sai da lista até a próxima cobrança.</p></section>';
  }
  h += '<div class="section-title"><h2>Planos</h2><button type="button" class="btn btn-sm btn-primary" data-act="newPlan"'+(c.services.length?'':' disabled')+'>+ Plano</button></div>';
  if(!c.plans.length) h += '<div class="card empty small">Crie um plano, por exemplo: “Clube Corte” com 4 cortes por mês.</div>';
  else h += '<div class="stack" style="gap:10px">'+c.plans.map(p => {
    const n = active.filter(s => s.planId===p.id).length;
    const svcs = (p.serviceIds||[]).map(id => (c.services.find(s => s.id===id)||{}).name).filter(Boolean).join(', ');
    return '<article class="card client-row"><div style="min-width:0;display:flex;flex-direction:column;gap:2px"><b>'+esc(p.name)+'</b>'+
      '<span class="soft small">'+money(p.price)+'/mês · '+esc(p.uses)+'x por mês</span><span class="muted tiny">Vale para: '+esc(svcs||'—')+' · '+n+' assinante'+(n===1?'':'s')+'</span></div>'+
      '<button type="button" class="btn btn-sm btn-ghost" data-act="editPlan" data-id="'+esc(p.id)+'">Editar</button></article>';
  }).join('')+'</div>';
  const canSub = c.plans.length && c.fixedClients.length;
  h += '<div class="section-title"><h2>Assinantes</h2><button type="button" class="btn btn-sm btn-primary" data-act="newSub"'+(canSub?'':' disabled')+'>+ Assinante</button></div>';
  if(!c.fixedClients.length) h += '<div class="card empty small">Assinantes são clientes fixos. Cadastre um na aba Clientes primeiro.</div>';
  else if(!active.length) h += '<div class="card empty small">Nenhum assinante ainda.</div>';
  else h += '<div class="stack" style="gap:10px">'+active.map(s => {
    const f = c.fixedClients.find(x => x.id===s.clientId); const p = planOf(s); if(!f || !p) return '';
    const used = planUsed(s, mk); const isPaid = !!(s.paid && s.paid[mk]); const sst = subStatus(s, mk);
    const log = ((s.bill||{})[mk])||{}; const lastSent = log.vencido || log.aguardando;
    return '<article class="card stack" style="gap:8px"><div class="client-row"><div style="min-width:0;display:flex;flex-direction:column;gap:2px">'+
      '<b>'+esc(f.name)+'</b><span class="soft small">'+esc(p.name)+' · '+money(p.price)+'/mês</span>'+
      '<span class="muted tiny">Usou '+used+' de '+esc(p.uses)+' em '+monthLabel(mk)+' · desde '+fmtShort(s.start)+'</span></div>'+
      subBadge(sst)+'</div>'+
      (lastSent && !isPaid ? '<span class="muted tiny">Última cobrança enviada: '+fmtShort(lastSent)+'</span>' : '')+
      (subBlocked(s) ? '<span class="err tiny">Uso do clube pausado por atraso.</span>' : '')+
      '<div class="row" style="gap:8px"><button type="button" class="btn btn-sm" data-act="togglePaid" data-id="'+esc(s.id)+'">'+(isPaid?'Desmarcar pagamento':'Marcar como pago')+'</button>'+
      (isPaid || sst.st==='futuro' ? '' : waBtn(f.phone, billMsg(f, p, sst, mk), 'Cobrar', 'data-mark="bill" data-id="'+esc(s.id)+'" data-st="'+(sst.st==='vencido'?'vencido':'aguardando')+'"'))+
      '<button type="button" class="btn btn-sm btn-ghost" data-act="editSub" data-id="'+esc(s.id)+'">Editar</button></div></article>';
  }).join('')+'</div>';
  h += '<p class="muted tiny" style="margin:0">Os usos são contados pelos agendamentos feitos “pelo plano” no mês (cancelados não contam). O assinante agenda pela página informando o WhatsApp dele.</p>';
  return h+'</div>';
}

/* ----- ajustes ----- */
function viewConfig(){
  const d = S.draft;
  const bind = (p,v,type,extra) => 'data-bind="'+p+'"'+(type?' data-type="'+type+'"':'')+(extra||'')+' value="'+esc(v)+'"';
  let h = '<div class="stack"><h1>Ajustes</h1>';
  h += '<section class="card stack"><h2>Barbearia</h2>'+
    '<div class="field"><label for="c-shop">Nome</label><input id="c-shop" type="text" '+bind('shop.name',d.shop.name)+'></div>'+
    '<div class="field"><label for="c-phone">WhatsApp (com DDD)</label><input id="c-phone" type="tel" '+bind('shop.phone',d.shop.phone)+' placeholder="(11) 90000-0000"></div>'+
    '<h3 style="margin-top:6px">Endereço</h3>'+
    '<div class="grid2"><div class="field"><label for="c-cep">CEP</label><div class="row" style="flex-wrap:nowrap;gap:8px">'+
      '<input id="c-cep" type="text" inputmode="numeric" maxlength="9" placeholder="00000-000" autocomplete="postal-code" '+bind('shop.cep',d.shop.cep)+' data-input="cep">'+
      '<button type="button" class="btn" data-act="cepLookup">Buscar</button></div></div>'+
      '<div class="field"><label for="c-num">Número</label><input id="c-num" type="text" inputmode="numeric" '+bind('shop.number',d.shop.number)+' placeholder="Ex.: 120"></div></div>'+
    (S.cepMsg?'<p class="small '+(S.cepErr?'err':'muted')+'" style="margin:0" role="status">'+esc(S.cepMsg)+'</p>':'<p class="muted tiny" style="margin:0">Digite o CEP e o endereço é preenchido sozinho. Depois é só colocar o número.</p>')+
    '<div class="field"><label for="c-street">Rua</label><input id="c-street" type="text" '+bind('shop.street',d.shop.street||(d.shop.cep?'':d.shop.address)||'')+'></div>'+
    '<div class="grid2"><div class="field"><label for="c-comp">Complemento</label><input id="c-comp" type="text" '+bind('shop.complement',d.shop.complement)+' placeholder="Opcional"></div>'+
      '<div class="field"><label for="c-dist">Bairro</label><input id="c-dist" type="text" '+bind('shop.district',d.shop.district)+'></div></div>'+
    '<div class="grid2"><div class="field"><label for="c-city">Cidade</label><input id="c-city" type="text" '+bind('shop.city',d.shop.city)+'></div>'+
      '<div class="field"><label for="c-uf">UF</label><input id="c-uf" type="text" maxlength="2" '+bind('shop.uf',d.shop.uf)+'></div></div>'+
    '</section>';

  h += '<section class="card stack"><h2>Equipe</h2>'+
    '<fieldset style="border:none;padding:0;margin:0"><legend class="sr">Quem atende</legend>'+
    '<label class="check"><input type="radio" name="team" data-bind="team" data-type="radio-bool" value="0" data-rerender="1"'+(d.team?'':' checked')+'> Só eu</label>'+
    '<label class="check"><input type="radio" name="team" data-bind="team" data-type="radio-bool" value="1" data-rerender="1"'+(d.team?' checked':'')+'> Eu e funcionários</label></fieldset>';
  d.staff.forEach((s,i) => {
    if(!d.team && s.id!=='owner') return;
    const isOwner = s.id==='owner';
    h += '<div class="row" style="align-items:flex-end;flex-wrap:nowrap"><div class="field" style="flex:1"><label for="st-n-'+i+'">'+(isOwner?'Você (dono)':'Funcionário')+'</label>'+
      '<input id="st-n-'+i+'" type="text" '+bind('staff.'+i+'.name',s.name)+' placeholder="Nome"></div>'+
      (isOwner ? '' : '<label class="check small" style="flex:none"><input type="checkbox" data-bind="staff.'+i+'.active" data-type="check"'+(s.active!==false?' checked':'')+'> Ativo</label>'+
      '<button type="button" class="btn btn-sm btn-danger icon-btn" data-act="rmStaff" data-i="'+i+'" aria-label="Remover '+esc(s.name||'funcionário')+'">✕</button>')+'</div>';
    if(d.team) h += '<div class="row" style="gap:4px 12px;margin:-4px 0 6px" role="group" aria-label="Folga semanal de '+esc(s.name||'funcionário')+'"><span class="muted tiny">Folga semanal:</span>'+
      [1,2,3,4,5,6,0].map(wd => '<label class="check tiny" style="min-height:32px;gap:6px"><input type="checkbox" data-offday="'+i+'" data-wd="'+wd+'"'+((s.offDays||[]).indexOf(wd)>=0?' checked':'')+'> '+WD[wd]+'</label>').join('')+'</div>';
  });
  if(d.team) h += '<button type="button" class="btn btn-ghost" data-act="addStaff">+ Adicionar funcionário</button><p class="muted tiny" style="margin:0">Folga semanal: o profissional não aparece nesses dias. Para férias ou um dia específico, use “Bloquear” na Agenda.</p>';
  h += '</section>';

  h += '<section class="card stack"><h2>Serviços e preços</h2>';
  d.services.forEach((s,i) => {
    h += '<div class="grid3"><div class="field"><label for="sv-n-'+i+'">Serviço</label><input id="sv-n-'+i+'" type="text" '+bind('services.'+i+'.name',s.name)+'></div>'+
      '<div class="field"><label for="sv-d-'+i+'">Minutos</label><input id="sv-d-'+i+'" type="number" min="5" step="5" inputmode="numeric" '+bind('services.'+i+'.dur',s.dur,'num')+'></div>'+
      '<div class="field"><label for="sv-p-'+i+'">Preço R$</label><input id="sv-p-'+i+'" type="number" min="0" step="1" inputmode="decimal" '+bind('services.'+i+'.price',s.price,'num')+'></div>'+
      '<button type="button" class="btn btn-sm btn-danger icon-btn" style="min-height:46px" data-act="rmService" data-i="'+i+'" aria-label="Remover '+esc(s.name||'serviço')+'">✕</button></div>';
  });
  h += '<button type="button" class="btn btn-ghost" data-act="addService">+ Adicionar serviço</button></section>';

  h += '<section class="card"><h2 style="margin-bottom:6px">Horários de atendimento</h2>';
  const order = [1,2,3,4,5,6,0];
  order.forEach(i => {
    const x = d.hours[i];
    h += '<div class="hours-row"><label class="check small"><input type="checkbox" data-bind="hours.'+i+'.open" data-type="check" data-rerender="1"'+(x.open?' checked':'')+'> '+WD[i]+'</label>';
    if(x.open){
      h += '<div class="field"><label class="sr" for="h-s-'+i+'">Abre '+WDL[i]+'</label><input id="h-s-'+i+'" type="time" '+bind('hours.'+i+'.start',x.start)+'></div>'+
           '<div class="field"><label class="sr" for="h-e-'+i+'">Fecha '+WDL[i]+'</label><input id="h-e-'+i+'" type="time" '+bind('hours.'+i+'.end',x.end)+'></div>'+
           '<div class="lunch"><label class="check tiny"><input type="checkbox" data-bind="hours.'+i+'.lunch" data-type="check" data-rerender="1"'+(x.lunch?' checked':'')+'> Pausa</label>'+
           (x.lunch ? '<label class="sr" for="h-ls-'+i+'">Início da pausa</label><input id="h-ls-'+i+'" type="time" '+bind('hours.'+i+'.ls',x.ls)+'><span class="muted tiny">até</span><label class="sr" for="h-le-'+i+'">Fim da pausa</label><input id="h-le-'+i+'" type="time" '+bind('hours.'+i+'.le',x.le)+'>' : '')+'</div>';
    } else h += '<span class="muted small" style="grid-column:2 / -1">Fechado</span>';
    h += '</div>';
  });
  h += '<div class="grid2" style="margin-top:12px"><div class="field"><label for="c-step">Intervalo entre horários</label><select id="c-step" data-bind="step">'+
    '<option value="auto"'+(d.step==='auto'?' selected':'')+'>Igual à duração do serviço</option>'+
    [15,20,30,40,60].map(v => '<option value="'+v+'"'+(d.step!=='auto' && Number(d.step)===v?' selected':'')+'>A cada '+v+' min</option>').join('')+'</select>'+
    '<span class="muted tiny">Com serviço de 1 hora: 9h, 10h, 11h… Depois da pausa, recomeça no fim dela.</span></div>'+
    '<div class="field"><label for="c-ret">Chamar de volta após (dias)</label><input id="c-ret" type="number" min="5" step="1" '+bind('returnDays',d.returnDays,'num')+'></div></div></section>';

  h += '<section class="card stack"><h2>Cancelar e remarcar pelo cliente</h2>'+
    '<label class="check"><input type="checkbox" data-bind="allowClientChange" data-type="check"'+(d.allowClientChange?' checked':'')+'> Permitir que o cliente cancele ou remarque pela página</label>'+
    '<div class="field" style="max-width:260px"><label for="c-cd">Até quantos dias antes</label><input id="c-cd" type="number" min="0" step="1" inputmode="numeric" '+bind('cancelDays',d.cancelDays,'num')+'></div>'+
    '<p class="muted tiny" style="margin:0">Ex.: 1 = o cliente pode mudar até o dia anterior; 2 = até 2 dias antes; 0 = até o horário marcado. Com mais antecedência, dá tempo de avisar a lista de espera. Depois do prazo, o cliente vê um botão para falar com a barbearia. Você sempre pode cancelar ou remarcar pela Agenda.</p></section>';

  const au = d.auto;
  h += '<section class="card stack"><h2>Automação da agenda</h2>'+
    '<label class="check"><input type="checkbox" data-bind="auto.confirm" data-type="check"'+(au.confirm?' checked':'')+'> Confirmar sozinho na hora do corte (Agendado → Confirmado)</label>'+
    '<label class="check"><input type="checkbox" data-bind="auto.done" data-type="check"'+(au.done?' checked':'')+'> Concluir sozinho depois do término</label>'+
    '<div class="field" style="max-width:260px"><label for="a-tol">Minutos depois do término para concluir</label><input id="a-tol" type="number" min="0" step="5" inputmode="numeric" '+bind('auto.tolerance',au.tolerance,'num')+'></div>'+
    '<label class="check"><input type="checkbox" data-bind="auto.thanks" data-type="check"'+(au.thanks?' checked':'')+'> Mandar agradecimento quando concluir</label>'+
    '<label class="check"><input type="checkbox" data-bind="auto.remindDay" data-type="check"'+(au.remindDay?' checked':'')+'> Lembrete 1 dia antes</label>'+
    '<div class="row" style="gap:10px;align-items:center"><label class="check" style="flex:none"><input type="checkbox" data-bind="auto.remindHour" data-type="check"'+(au.remindHour?' checked':'')+'> Lembrete</label>'+
      '<input id="a-hb" type="number" min="1" step="1" inputmode="numeric" style="width:90px" aria-label="Horas antes do corte" '+bind('auto.hourBefore',au.hourBefore,'num')+'><span class="soft small">hora(s) antes do corte</span></div>'+
    '<p class="muted tiny" style="margin:0">Exemplo: corte às 9h que não foi cancelado nem remarcado → às 9h vira Confirmado; às 10h15 (fim + 15 min) vira Concluído e o agradecimento entra em “Mensagens para enviar agora”, na Agenda. Se o cliente faltar, mude o status para Faltou. Neste protótipo, a automação roda enquanto o painel está aberto; na versão final, um servidor faz isso 24h.</p></section>';

  const bl = d.bill;
  h += '<section class="card stack"><h2>Cobrança do clube</h2>'+
    '<div class="grid2"><div class="field"><label for="b-due">Dia do vencimento</label><input id="b-due" type="number" min="1" max="28" step="1" inputmode="numeric" '+bind('bill.dueDay',bl.dueDay,'num')+'></div>'+
    '<div class="field"><label for="b-before">Começar a cobrar (dias antes)</label><input id="b-before" type="number" min="0" step="1" inputmode="numeric" '+bind('bill.before',bl.before,'num')+'></div></div>'+
    '<fieldset style="border:none;padding:0;margin:0"><legend class="lbl">Enviar cobrança quando a mensalidade estiver</legend>'+
      '<label class="check"><input type="checkbox" data-bind="bill.notifyWaiting" data-type="check"'+(bl.notifyWaiting?' checked':'')+'> Aguardando pagamento (antes de vencer)</label>'+
      '<label class="check"><input type="checkbox" data-bind="bill.notifyLate" data-type="check"'+(bl.notifyLate?' checked':'')+'> Vencida</label></fieldset>'+
    '<div class="grid2"><div class="field"><label for="b-rep">Repetir cobrança de vencida a cada (dias)</label><input id="b-rep" type="number" min="0" step="1" inputmode="numeric" '+bind('bill.repeat',bl.repeat,'num')+'></div>'+
    '<div class="field"><label for="b-block">Pausar o clube após atraso de (dias)</label><input id="b-block" type="number" min="0" step="1" inputmode="numeric" '+bind('bill.blockAfter',bl.blockAfter,'num')+'></div></div>'+
    '<p class="muted tiny" style="margin:0">Exemplo: vencimento dia 10 e cobrar 3 dias antes → no dia 7 o assinante entra em “Aguardando pagamento” e aparece em Clube › Cobranças para enviar hoje. Depois do dia 10, vira “Vencido”. Repetir = 0 manda só uma vez. Pausar = 0 nunca bloqueia o uso do clube.</p></section>';

  h += '<section class="card stack"><h2>Mensagens do WhatsApp</h2>'+
    '<p class="muted small" style="margin:0">Escreva do seu jeito. As palavras entre chaves são trocadas sozinhas pelos dados do agendamento:</p>'+
    '<div class="row" style="gap:6px">'+TPL_VARS.map(v => '<code class="var">{'+v+'}</code>').join('')+'</div>'+
    Object.keys(TPL_LABELS).map(k => '<div class="field"><div class="row between"><label for="tpl-'+k+'">'+TPL_LABELS[k]+'</label>'+
      '<button type="button" class="btn btn-sm btn-ghost" data-act="tplReset" data-k="'+k+'">Restaurar padrão</button></div>'+
      '<textarea id="tpl-'+k+'" rows="5" data-bind="templates.'+k+'">'+esc(d.templates[k])+'</textarea>'+
      (TPL_EXTRA[k]?'<span class="muted tiny">'+esc(TPL_EXTRA[k])+'</span>':'')+'</div>').join('')+
    '</section>';

  h += '<section class="card stack"><h2>Sobre este protótipo</h2>'+
    '<p class="soft small" style="margin:0">'+storageLine()+'</p>'+
    (S.cloudNote?'<p class="err" style="margin:0">'+esc(S.cloudNote)+'</p>':'')+
    '<p class="soft small" style="margin:0">As mensagens abrem o WhatsApp com o texto pronto; você só aperta enviar. O envio 100% automático precisa da API oficial do WhatsApp na versão final.</p>'+
    '<p class="soft small" style="margin:0">Para testar como cliente, use a aba “Página do cliente”. Para clientes de verdade agendarem pelo celular deles, a versão final precisa de um servidor próprio.</p>'+
    '<button type="button" class="btn" data-act="loadDemo">Recarregar dados de exemplo</button>'+
    '<button type="button" class="btn btn-danger" data-act="wipe">'+(S.wipeArmed?'Toque de novo para apagar tudo':'Apagar todos os agendamentos de teste')+'</button>'+credito()+'</section>';
  h += '<p id="cfg-err" class="err" style="margin:0"></p></div>';
  return h;
}
function saveBar(){
  return '<div class="savebar"><div class="wrap row" style="flex-wrap:nowrap"><button type="button" class="btn btn-ghost" data-act="tab" data-v="agenda">Cancelar</button><button type="button" class="btn btn-primary" style="flex:1" data-act="saveConfig">Salvar ajustes</button></div></div>';
}
function setPath(obj, path, val){
  const ks = path.split('.'); let o = obj;
  for(let i=0;i<ks.length-1;i++){ o = o[ks[i]]; if(o==null) return; }
  o[ks[ks.length-1]] = val;
}
function syncDraft(){
  if(!S.draft) return;
  document.querySelectorAll('#app [data-bind]').forEach(el => {
    const t = el.dataset.type; let v;
    if(t==='check') v = el.checked;
    else if(t==='radio-bool'){ if(!el.checked) return; v = el.value==='1'; }
    else if(t==='num') v = el.value==='' ? '' : Number(el.value);
    else v = el.value;
    setPath(S.draft, el.dataset.bind, v);
  });
  const offMap = {};
  document.querySelectorAll('#app [data-offday]').forEach(el => { const i = el.dataset.offday; offMap[i] = offMap[i] || []; if(el.checked) offMap[i].push(Number(el.dataset.wd)); });
  Object.keys(offMap).forEach(i => { if(S.draft.staff[i]) S.draft.staff[i].offDays = offMap[i]; });
}

/* ----- página do cliente ----- */
function viewCliente(){
  const c = S.config, b = S.bk;
  const back = '<p style="text-align:center;margin:28px 0 0"><a class="small" href="#">← Voltar ao painel do dono</a></p>';
  const addr = fullAddress(c.shop);
  if(b.done){
    const x = b.done;
    const avisar = c.shop.phone ? waLink(c.shop.phone, 'Olá! Acabei de agendar pelo link:\n'+x.serviceName+(c.team?' com '+x.staffName:'')+'\n'+fmtLong(x.date)+' às '+x.start+'\nNome: '+x.clientName) : '';
    return '<main><div class="wrap" style="max-width:520px"><div class="stack" style="padding-top:48px;text-align:center">'+
      '<div class="success-ic"><svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#E0A458" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"></path></svg></div>'+
      '<h1>Tudo certo, '+esc(firstName(x.clientName))+'!</h1><p class="muted" style="margin:0">Seu horário está reservado.</p>'+
      '<div class="card" style="text-align:left">'+
        '<div class="kv"><span>Serviço</span><span>'+esc(x.serviceName)+'</span></div>'+
        (c.team?'<div class="kv"><span>Profissional</span><span>'+esc(x.staffName)+'</span></div>':'')+
        '<div class="kv"><span>Quando</span><span>'+esc(fmtLong(x.date))+' às '+esc(x.start)+'</span></div>'+
        '<div class="kv"><span>Valor</span><span>'+(x.serviceKind==='plan'?'Incluso no clube':money(x.price))+'</span></div>'+
        (addr?'<div class="kv"><span>Endereço</span><span>'+esc(addr)+'</span></div>':'')+
      '</div>'+
      (c.allowClientChange?'<p class="muted small" style="margin:0">Precisa mudar? Use “Meus horários” para remarcar ou cancelar '+prazoTxt()+'.</p>':'')+
      (avisar?'<a class="btn btn-primary btn-block" href="'+esc(avisar)+'" target="_blank" rel="noopener">'+waIcon()+' Avisar a barbearia no WhatsApp</a>':'')+
      '<button type="button" class="btn btn-block" data-act="bkAgain">Fazer outro agendamento</button>'+back+
      '</div></div></main>';
  }
  let h = '<main><div class="wrap" style="max-width:560px"><div class="stack" style="gap:22px">';
  h += '<div class="client-head"><span class="kicker">'+esc(c.shop.name)+'</span><h1>'+(b.mode==='meus'?'Meus horários':'Agende seu horário')+'</h1>'+(addr?'<span class="muted small">'+esc(addr)+'</span>':'')+'</div>';
  h += '<div class="row" role="group" aria-label="O que você quer fazer" style="gap:8px">'+
    '<button type="button" class="chip" data-act="bkMode" data-m="novo" aria-pressed="'+(b.mode!=='meus')+'">Agendar</button>'+
    '<button type="button" class="chip" data-act="bkMode" data-m="meus" aria-pressed="'+(b.mode==='meus')+'">Meus horários</button></div>';
  if(b.mode==='meus') return h + viewMeus() + back + '</div></div></main>';

  const fixed = fixedByPhone(b.phone);
  const myCombos = combosFor(fixed);
  const sub = subFor(fixed), plan = planOf(sub);
  const myPlan = planOffers(fixed);
  let svc = findOffer(b.serviceId);
  if(svc && svc.kind==='combo' && !myCombos.some(k => k.id===svc.id)) svc = null;
  if(svc && svc.kind==='plan' && !myPlan.some(k => k.id===svc.id)) svc = null;
  const staff = activeStaff();
  const showStaff = c.team && staff.length>1;
  const sid = showStaff ? b.staffId : (staff[0] ? staff[0].id : 'owner');
  const dayIds = sid==='any' ? staff.map(s => s.id) : [sid];
  const t0 = today();
  const days = []; for(let i=0;i<14;i++) days.push(addDays(t0,i));
  const mk = monthKey(b.date || t0);
  const paused = sub ? subBlocked(sub) : false;
  const left = sub && !paused ? planLeft(sub, mk) : 0;

  h += '<section class="stack" style="gap:10px"><h3>1. Seus dados</h3>'+
    '<div class="field"><label for="bk-phone">WhatsApp (com DDD)</label><input id="bk-phone" type="tel" autocomplete="tel" placeholder="(11) 90000-0000" value="'+esc(b.phone)+'" data-input="bkPhone"></div>'+
    '<div class="field"><label for="bk-name">Nome</label><input id="bk-name" type="text" autocomplete="name" value="'+esc(b.name)+'" data-input="bkName"></div>'+
    '<div class="field"><label for="bk-bday">Aniversário (opcional)</label><input id="bk-bday" type="text" inputmode="numeric" maxlength="5" placeholder="DD/MM" value="'+esc(b.birthday||'')+'" data-input="bkBday" style="max-width:160px">'+
    '<span class="muted tiny">Só dia e mês, para a gente te mandar os parabéns.</span></div>'+
    (fixed ? '<div class="note">Olá, '+esc(firstName(fixed.name))+'! Você é cliente fixo'+(plan?' e assinante do '+esc(plan.name):'')+(myCombos.length||plan?'. Veja suas opções exclusivas no próximo passo.':'.')+'</div>'
           : '<span class="muted tiny">A barbearia usa seu WhatsApp para confirmar e lembrar do horário. Clientes fixos e assinantes veem suas opções exclusivas.</span>')+
    '</section>';
  h += '<section class="stack" style="gap:10px"><h3>2. Serviço</h3>';
  if(myPlan.length){
    h += '<span class="lbl">Seu clube: '+esc(plan.name)+' · '+(paused ? 'pausado: mensalidade em atraso, fale com a barbearia' : (left>0 ? 'restam '+left+' de '+esc(plan.uses)+' em '+monthLabel(mk) : 'usos de '+monthLabel(mk)+' esgotados'))+'</span>'+myPlan.map(k =>
      '<button type="button" class="svc" data-act="bkSvc" data-id="'+esc(k.id)+'" aria-pressed="'+(svc && k.id===svc.id)+'"'+(left>0?'':' disabled')+'><span style="display:flex;flex-direction:column;min-width:0"><b style="font-weight:600">'+esc(k.name)+'<span class="tag">Clube</span></b><span class="muted small">'+esc(k.dur)+' min</span></span><b>Incluso</b></button>').join('');
    h += '<span class="lbl" style="margin-top:6px">Outros serviços</span>';
  }
  h += c.services.map(s =>
    '<button type="button" class="svc" data-act="bkSvc" data-id="'+esc(s.id)+'" aria-pressed="'+(svc && s.id===svc.id)+'"><span style="display:flex;flex-direction:column"><b style="font-weight:600">'+esc(s.name)+'</b><span class="muted small">'+esc(s.dur)+' min</span></span><b>'+money(s.price)+'</b></button>').join('');
  if(myCombos.length){
    h += '<span class="lbl" style="margin-top:6px">Seus combos exclusivos</span>'+myCombos.map(k =>
      '<button type="button" class="svc" data-act="bkSvc" data-id="'+esc(k.id)+'" aria-pressed="'+(svc && k.id===svc.id)+'"><span style="display:flex;flex-direction:column;min-width:0"><b style="font-weight:600">'+esc(k.name)+'<span class="tag">Exclusivo</span></b><span class="muted small">'+esc(comboDesc(k))+' · '+esc(k.dur)+' min</span></span><b>'+money(k.price)+'</b></button>').join('');
  }
  h += '</section>';
  let step = 3;
  if(showStaff){
    h += '<section class="stack" style="gap:10px"><h3>'+(step++)+'. Profissional</h3><div class="row">'+
      '<button type="button" class="chip" data-act="bkStaff" data-id="any" aria-pressed="'+(b.staffId==='any')+'">Qualquer um</button>'+
      staff.map(s => '<button type="button" class="chip" data-act="bkStaff" data-id="'+esc(s.id)+'" aria-pressed="'+(b.staffId===s.id)+'">'+esc(s.name)+'</button>').join('')+'</div></section>';
  }
  h += '<section class="stack" style="gap:10px"><h3>'+(step++)+'. Dia</h3><div class="days">'+days.map(d => {
    const dd = parseD(d); const closed = dayClosedFor(d, dayIds);
    return '<button type="button" class="day" data-act="bkDay" data-d="'+d+'" aria-pressed="'+(b.date===d)+'"'+(closed?' disabled':'')+' aria-label="'+esc(fmtLong(d))+(closed?' (fechado)':'')+'"><span>'+(d===t0?'Hoje':WD[dd.getDay()])+'</span><b>'+pad(dd.getDate())+'</b></button>';
  }).join('')+'</div></section>';
  h += '<section class="stack" style="gap:10px"><h3>'+(step++)+'. Horário</h3>';
  if(!svc) h += '<p class="muted small" style="margin:0">Escolha um serviço.</p>';
  else if(!b.date) h += '<p class="muted small" style="margin:0">Escolha um dia para ver os horários livres.</p>';
  else {
    const slots = freeSlots(b.date, Number(svc.dur)||30, sid);
    h += slots.length ? '<div class="times">'+slots.map(s => '<button type="button" class="chip" data-act="bkTime" data-t="'+s.t+'" data-staff="'+esc(s.staff)+'" aria-pressed="'+(b.time===s.t)+'">'+s.t+'</button>').join('')+'</div>'
      : '<p class="muted small" style="margin:0">Nenhum horário livre neste dia.</p>';
    h += waitBlock();
  }
  h += '</section>';
  const ok = svc && b.date && b.time;
  h += '<div class="stack" style="gap:10px">'+(ok?'<p class="soft small" style="margin:0;text-align:center">'+esc(svc.name)+' · '+esc(fmtLong(b.date))+' às '+esc(b.time)+'</p>':'')+
    (b.error?'<p class="err" style="margin:0;text-align:center">'+esc(b.error)+'</p>':'')+
    '<button type="button" class="btn btn-primary btn-block" style="min-height:54px;font-size:17px" data-act="bkConfirm"'+(ok?'':' disabled')+'>Confirmar agendamento</button></div>';
  h += back+'</div></div></main>';
  return h;
}
function waitBlock(){
  const b = S.bk;
  if(b.waitDone && b.waitDone.date===b.date) return '<div class="note">Pronto! Você está na lista de espera de '+esc(fmtLong(b.waitDone.date))+'. Se abrir uma vaga, a barbearia te chama no WhatsApp.</div>';
  if(!b.waitOpen) return '<button type="button" class="btn btn-ghost btn-sm" style="align-self:flex-start" data-act="waitOpen">Não achou um bom horário? Entrar na lista de espera</button>';
  return '<div class="card stack" style="gap:10px"><b>Lista de espera de '+esc(fmtLong(b.date))+'</b><span class="muted small">Qual período você prefere?</span><div class="row" role="group" aria-label="Período">'+
    Object.keys(PERIODS).map(p => '<button type="button" class="chip" data-act="waitPeriod" data-p="'+p+'" aria-pressed="'+(b.waitPeriod===p)+'">'+PERIODS[p].charAt(0).toUpperCase()+PERIODS[p].slice(1)+'</button>').join('')+'</div>'+
    '<span class="muted tiny">Usamos o nome e o WhatsApp do passo 1.</span>'+
    (b.waitErr?'<p class="err" style="margin:0">'+esc(b.waitErr)+'</p>':'')+
    '<button type="button" class="btn btn-primary" data-act="waitJoin">Entrar na lista de espera</button></div>';
}
function viewMeus(){
  const c = S.config, b = S.bk;
  let h = '<section class="stack" style="gap:10px"><div class="field"><label for="bk-phone">Seu WhatsApp (com DDD)</label><div class="row" style="flex-wrap:nowrap;gap:8px">'+
    '<input id="bk-phone" type="tel" autocomplete="tel" placeholder="(11) 90000-0000" value="'+esc(b.phone)+'" data-input="bkPhoneQuiet">'+
    '<button type="button" class="btn" data-act="bkFind">Ver</button></div></div></section>';
  if(b.msg) h += '<div class="note">'+esc(b.msg)+'</div>';
  if(!b.found) return h;
  const d = normPhone(b.phone);
  if(d.length<10) return h+'<p class="err" style="margin:0">Informe o WhatsApp com DDD.</p>';
  const now = today();
  const mine = S.bookings.filter(x => normPhone(x.clientPhone)===d && x.date>=now && (x.status==='agendado'||x.status==='confirmado'))
    .sort((a,z) => a.date===z.date ? toMin(a.start)-toMin(z.start) : (a.date<z.date?-1:1));
  if(!mine.length) return h+'<div class="card empty small">Nenhum horário marcado com esse WhatsApp.</div>';
  return h + mine.map(x => {
    let card = '<article class="card stack" style="gap:10px"><div class="client-row"><div style="min-width:0;display:flex;flex-direction:column;gap:2px">'+
      '<b>'+esc(fmtLong(x.date))+' às '+esc(x.start)+'</b><span class="soft small">'+esc(x.serviceName)+(c.team?' com '+esc(x.staffName):'')+'</span></div>'+badge(x.status)+'</div>';
    if(b.resched && b.resched.id===x.id) card += reschedBlock(x);
    else if(canClientChange(x)) card += '<div class="row" style="gap:8px"><button type="button" class="btn btn-sm" data-act="rsStart" data-id="'+esc(x.id)+'">Remarcar</button>'+
      '<button type="button" class="btn btn-sm btn-danger" data-act="clCancel" data-id="'+esc(x.id)+'">'+(b.cancelArm===x.id?'Toque de novo para cancelar':'Cancelar')+'</button></div>';
    else card += '<div class="client-row"><span class="muted tiny">'+(c.allowClientChange?'Pela página dá para mudar só '+prazoTxt()+'. Agora, fale com a barbearia.':'Para mudar, fale com a barbearia.')+'</span>'+
      (c.shop.phone ? waBtn(c.shop.phone, 'Olá! Preciso mudar meu horário de '+fmtLong(x.date)+' às '+x.start+'. Nome: '+x.clientName, 'Falar com a barbearia') : '')+'</div>';
    return card+'</article>';
  }).join('');
}
function reschedBlock(x){
  const r = S.bk.resched, t0 = today();
  const days = []; for(let i=0;i<14;i++) days.push(addDays(t0,i));
  const dur = bookingDur(x);
  let h = '<div class="stack" style="gap:10px"><span class="lbl">Escolha o novo dia</span><div class="days">'+days.map(d => {
    const dd = parseD(d); const closed = dayClosedFor(d, [x.staffId]);
    return '<button type="button" class="day" data-act="rsDay" data-d="'+d+'" aria-pressed="'+(r.date===d)+'"'+(closed?' disabled':'')+' aria-label="'+esc(fmtLong(d))+'"><span>'+(d===t0?'Hoje':WD[dd.getDay()])+'</span><b>'+pad(dd.getDate())+'</b></button>';
  }).join('')+'</div>';
  if(r.date){
    const slots = freeSlots(r.date, dur, x.staffId, x.id);
    h += '<span class="lbl">Novo horário</span>'+(slots.length ? '<div class="times">'+slots.map(s => '<button type="button" class="chip" data-act="rsTime" data-t="'+s.t+'" aria-pressed="'+(r.time===s.t)+'">'+s.t+'</button>').join('')+'</div>' : '<p class="muted small" style="margin:0">Nenhum horário livre neste dia.</p>');
  }
  if(r.error) h += '<p class="err" style="margin:0">'+esc(r.error)+'</p>';
  h += '<div class="row" style="gap:8px"><button type="button" class="btn btn-sm btn-ghost" data-act="rsBack">Voltar</button>'+
    '<button type="button" class="btn btn-sm btn-primary" data-act="rsConfirm"'+(r.date && r.time?'':' disabled')+'>Confirmar remarcação</button></div></div>';
  return h;
}

/* ----- modais ----- */
function renderModal(){
  const root = document.getElementById('modal-root');
  const m = S.modal;
  if(!m){ root.innerHTML=''; return; }
  let inner = '';
  if(m.type==='edit') inner = modalEdit(m);
  if(m.type==='msgs') inner = modalMsgs(m);
  if(m.type==='fixed') inner = modalFixed(m);
  if(m.type==='combo') inner = modalCombo(m);
  if(m.type==='block') inner = modalBlock(m);
  if(m.type==='plan') inner = modalPlan(m);
  if(m.type==='sub') inner = modalSub(m);
  root.innerHTML = '<div class="modal-back" data-act="closeBack"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="m-title">'+inner+'</div></div>';
  const f = root.querySelector('[autofocus]'); if(f) f.focus();
}
function modalEdit(m){
  const c = S.config, b = m.b;
  const staff = c.team ? (c.staff||[]).filter(s => s.name && (s.active!==false || s.id===b.staffId)) : (c.staff||[]).filter(s => s.id==='owner');
  const fx = b.fixedSel!=null ? (c.fixedClients.find(f => f.id===b.fixedSel)||null) : fixedByPhone(b.clientPhone);
  let combos = combosFor(fx);
  const cur = findOffer(b.serviceId);
  if(cur && cur.kind==='combo' && !combos.some(k => k.id===cur.id)) combos = combos.concat([cur]);
  let plans = planOffers(fx);
  if(cur && cur.kind==='plan' && !plans.some(k => k.id===cur.id)) plans = plans.concat([cur]);
  const svcOpts = c.services.map(s => '<option value="'+esc(s.id)+'"'+(s.id===b.serviceId?' selected':'')+'>'+esc(s.name)+' ('+s.dur+' min · '+money(s.price)+')</option>').join('')+
    (combos.length ? '<optgroup label="Combo (antigo)">'+combos.map(k => '<option value="'+esc(k.id)+'"'+(k.id===b.serviceId?' selected':'')+'>'+esc(k.name)+' ('+k.dur+' min · '+money(k.price)+')</option>').join('')+'</optgroup>' : '')+
    (plans.length ? '<optgroup label="Pelo clube de assinatura">'+plans.map(k => '<option value="'+esc(k.id)+'"'+(k.id===b.serviceId?' selected':'')+'>'+esc(k.name)+' (clube · incluso)</option>').join('')+'</optgroup>' : '');
  const stOpts = Object.keys(STATUS).map(k => '<option value="'+k+'"'+(b.status===k?' selected':'')+'>'+STATUS[k][0]+'</option>').join('');
  const fixedSel = c.fixedClients.length ? '<div class="field"><label for="m-fixed">Cliente fixo</label><select id="m-fixed" data-change="mFixed"><option value="">Cliente avulso</option>'+
    c.fixedClients.slice().sort((a,z) => String(a.name).localeCompare(String(z.name))).map(f => '<option value="'+esc(f.id)+'"'+(fx && fx.id===f.id?' selected':'')+'>'+esc(f.name)+'</option>').join('')+'</select></div>' : '';
  return '<form id="edit-form" class="stack" novalidate>'+
    '<div class="row between"><h2 id="m-title">'+(m.isNew?'Novo agendamento':'Editar agendamento')+'</h2><button type="button" class="btn btn-sm btn-ghost" data-act="close">Fechar</button></div>'+
    fixedSel+
    '<div class="field"><label for="m-name">Cliente</label><input id="m-name" type="text" value="'+esc(b.clientName)+'"'+(m.isNew && !m.af?' autofocus':'')+'></div>'+
    '<div class="field"><label for="m-phone">WhatsApp</label><input id="m-phone" type="tel" value="'+esc(b.clientPhone)+'" placeholder="(11) 90000-0000"></div>'+
    '<div class="field"><label for="m-svc">Serviço</label><select id="m-svc" data-change="mRe">'+svcOpts+'</select></div>'+
    (c.team?'<div class="field"><label for="m-staff">Profissional</label><select id="m-staff" data-change="mRe">'+staff.map(s => '<option value="'+esc(s.id)+'"'+(s.id===b.staffId?' selected':'')+'>'+esc(s.name)+'</option>').join('')+'</select></div>':'')+
    '<div class="grid2"><div class="field"><label for="m-date">Dia</label><input id="m-date" type="date" value="'+esc(b.date)+'" data-change="mRe"></div>'+
    '<div class="field"><label for="m-time">Horário</label>'+timeField(m)+'</div></div>'+
    (m.custom ? '<p class="muted tiny" style="margin:0">Encaixe: escolha qualquer horário. O sistema avisa se bater com outro cliente. <button type="button" class="btn btn-sm btn-ghost" data-act="mSlots">Ver horários livres</button></p>'
              : '<p class="muted tiny" style="margin:0">Mostrando só os horários livres, pela duração do serviço. Para encaixar fora da grade, escolha “Outro horário”.</p>')+
    '<div class="field"><label for="m-status">Status</label><select id="m-status">'+stOpts+'</select></div>'+
    '<p id="m-err" class="err" style="margin:0">'+esc(m.error||'')+'</p>'+
    '<button type="submit" class="btn btn-primary btn-block">Salvar</button>'+
    (m.isNew?'':'<button type="button" class="btn btn-danger btn-block" data-act="delBooking">'+(m.delArmed?'Toque de novo para excluir':'Excluir agendamento')+'</button>')+
    '</form>';
}
function bookingDur(x){ const o = findOffer(x.serviceId); return Number(o && o.dur) || Number(x.dur) || 30; }
function timeField(m){
  const b = m.b; m.af = true;
  if(m.custom) return '<input id="m-time" type="time" value="'+esc(b.start)+'">';
  const off = findOffer(b.serviceId);
  const sid = S.config.team ? b.staffId : 'owner';
  const slots = b.date && off ? freeSlots(b.date, Number(off.dur)||30, sid, m.isNew ? null : b.id) : [];
  const has = slots.some(s => s.t===b.start);
  if(!has && b.start && !m.isNew && !m.touched){
    return '<select id="m-time" data-change="mRe"><option value="'+esc(b.start)+'" selected>'+esc(b.start)+' (atual)</option>'+
      slots.map(s => '<option value="'+s.t+'">'+s.t+'</option>').join('')+'<option value="__custom">Outro horário…</option></select>';
  }
  if(!has) b.start = slots[0] ? slots[0].t : '';
  return '<select id="m-time" data-change="mRe">'+(slots.length ? '' : '<option value="">Nenhum horário livre</option>')+
    slots.map(s => '<option value="'+s.t+'"'+(s.t===b.start?' selected':'')+'>'+s.t+'</option>').join('')+'<option value="__custom">Outro horário…</option></select>';
}
function modalFixed(m){
  const f = m.f;
  return '<form id="fixed-form" class="stack" novalidate>'+
    '<div class="row between"><h2 id="m-title">'+(m.isNew?'Novo cliente fixo':'Editar cliente fixo')+'</h2><button type="button" class="btn btn-sm btn-ghost" data-act="close">Fechar</button></div>'+
    '<div class="field"><label for="f-name">Nome</label><input id="f-name" type="text" value="'+esc(f.name)+'"'+(m.isNew?' autofocus':'')+'></div>'+
    '<div class="field"><label for="f-phone">WhatsApp (com DDD)</label><input id="f-phone" type="tel" value="'+esc(f.phone)+'" placeholder="(11) 90000-0000"></div>'+
    '<div class="field"><label for="f-bday">Aniversário (dia/mês)</label><input id="f-bday" type="text" inputmode="numeric" maxlength="5" value="'+esc(f.birthday||'')+'" placeholder="DD/MM"></div>'+
    '<div class="field"><label for="f-note">Observação</label><input id="f-note" type="text" value="'+esc(f.note||'')+'" placeholder="Ex.: corta a cada 15 dias, degradê baixo"></div>'+
    '<p class="muted tiny" style="margin:0">O cliente é reconhecido pelo WhatsApp quando agenda pela página e, se for assinante, vê o clube dele.</p>'+
    '<p id="f-err" class="err" style="margin:0">'+esc(m.error||'')+'</p>'+
    '<button type="submit" class="btn btn-primary btn-block">Salvar</button>'+
    (m.isNew?'':'<button type="button" class="btn btn-danger btn-block" data-act="delFixed">'+(m.delArmed?'Toque de novo para remover':'Remover cliente fixo')+'</button>')+
    '</form>';
}
function modalCombo(m){
  const c = S.config, k = m.k;
  const sel = c.services.filter(s => k.items.indexOf(s.id)>=0);
  const sumD = sel.reduce((a,s) => a+(Number(s.dur)||0),0), sumP = sel.reduce((a,s) => a+(Number(s.price)||0),0);
  return '<form id="combo-form" class="stack" novalidate>'+
    '<div class="row between"><h2 id="m-title">'+(m.isNew?'Novo combo':'Editar combo')+'</h2><button type="button" class="btn btn-sm btn-ghost" data-act="close">Fechar</button></div>'+
    '<div class="field"><label for="k-name">Nome do combo</label><input id="k-name" type="text" value="'+esc(k.name)+'" placeholder="Ex.: Combo Mensal"'+(m.isNew?' autofocus':'')+'></div>'+
    '<fieldset style="border:none;padding:0;margin:0"><legend class="lbl">Serviços incluídos</legend><div class="checks">'+
      c.services.map(s => '<label class="check"><input type="checkbox" class="k-svc" value="'+esc(s.id)+'" data-change="comboRe"'+(k.items.indexOf(s.id)>=0?' checked':'')+'> '+esc(s.name)+' <span class="muted small">('+s.dur+' min · '+money(s.price)+')</span></label>').join('')+
    '</div></fieldset>'+
    (sel.length?'<p class="muted small" style="margin:0">Separados somariam '+sumD+' min e '+money(sumP)+'.</p>':'')+
    '<div class="grid2"><div class="field"><label for="k-dur">Duração (min)</label><input id="k-dur" type="number" min="5" step="5" inputmode="numeric" value="'+esc(k.dur)+'" placeholder="'+(sumD||30)+'"></div>'+
    '<div class="field"><label for="k-price">Preço especial R$</label><input id="k-price" type="number" min="0" step="1" inputmode="decimal" value="'+esc(k.price)+'" placeholder="'+(sumP||0)+'"></div></div>'+
    '<fieldset style="border:none;padding:0;margin:0"><legend class="lbl">Quem pode usar</legend>'+
      '<label class="check"><input type="radio" name="k-scope" value="all" data-change="comboRe"'+(k.scope!=='some'?' checked':'')+'> Todos os clientes fixos</label>'+
      '<label class="check"><input type="radio" name="k-scope" value="some" data-change="comboRe"'+(k.scope==='some'?' checked':'')+'> Só os clientes que eu escolher</label>'+
      (k.scope==='some' ? '<div class="checks" style="padding-left:30px">'+c.fixedClients.map(f => '<label class="check"><input type="checkbox" class="k-cli" value="'+esc(f.id)+'"'+((k.clientIds||[]).indexOf(f.id)>=0?' checked':'')+'> '+esc(f.name)+'</label>').join('')+'</div>' : '')+
    '</fieldset>'+
    '<p id="k-err" class="err" style="margin:0">'+esc(m.error||'')+'</p>'+
    '<button type="submit" class="btn btn-primary btn-block">Salvar combo</button>'+
    (m.isNew?'':'<button type="button" class="btn btn-danger btn-block" data-act="delCombo">'+(m.delArmed?'Toque de novo para excluir':'Excluir combo')+'</button>')+
    '</form>';
}
function modalBlock(m){
  const c = S.config, k = m.k;
  const staff = (c.staff||[]).filter(s => s.name && s.active!==false);
  return '<form id="block-form" class="stack" novalidate>'+
    '<div class="row between"><h2 id="m-title">Folga ou bloqueio</h2><button type="button" class="btn btn-sm btn-ghost" data-act="close">Fechar</button></div>'+
    (c.team ? '<div class="field"><label for="bl-who">Para quem</label><select id="bl-who"><option value="all">Barbearia inteira</option>'+
      staff.map(s => '<option value="'+esc(s.id)+'"'+(k.staffId===s.id?' selected':'')+'>'+esc(s.name)+'</option>').join('')+'</select></div>' : '')+
    '<fieldset style="border:none;padding:0;margin:0"><legend class="lbl">Tipo</legend>'+
      '<label class="check"><input type="radio" name="bl-type" value="day" data-change="blockRe"'+(k.allDay?' checked':'')+'> Dia inteiro (folga, férias, feriado)</label>'+
      '<label class="check"><input type="radio" name="bl-type" value="period" data-change="blockRe"'+(k.allDay?'':' checked')+'> Só um período (consulta, almoço longo)</label></fieldset>'+
    '<div class="grid2"><div class="field"><label for="bl-from">'+(k.allDay?'De':'Dia')+'</label><input id="bl-from" type="date" value="'+esc(k.from)+'"></div>'+
      (k.allDay ? '<div class="field"><label for="bl-to">Até</label><input id="bl-to" type="date" value="'+esc(k.to||k.from)+'"></div>' : '<div></div>')+'</div>'+
    (k.allDay ? '' : '<div class="grid2"><div class="field"><label for="bl-start">Das</label><input id="bl-start" type="time" value="'+esc(k.start)+'"></div><div class="field"><label for="bl-end">Até</label><input id="bl-end" type="time" value="'+esc(k.end)+'"></div></div>')+
    '<div class="field"><label for="bl-reason">Motivo (só você vê)</label><input id="bl-reason" type="text" value="'+esc(k.reason||'')+'" placeholder="Ex.: Férias, Médico, Feriado"></div>'+
    '<p class="muted tiny" style="margin:0">Nesse período os horários somem da página do cliente. Agendamentos que já existem continuam marcados.</p>'+
    '<p id="bl-err" class="err" style="margin:0">'+esc(m.error||'')+'</p>'+
    '<button type="submit" class="btn btn-primary btn-block">Salvar bloqueio</button></form>';
}
function readBlock(m){
  const k = m.k, g = id => { const el = document.getElementById(id); return el ? el.value : null; };
  const who = g('bl-who'); if(who!==null) k.staffId = who;
  const t = document.querySelector('input[name="bl-type"]:checked'); if(t) k.allDay = t.value==='day';
  const f = g('bl-from'); if(f!==null) k.from = f;
  const to = g('bl-to'); if(to!==null) k.to = to;
  const st = g('bl-start'); if(st!==null) k.start = st;
  const en = g('bl-end'); if(en!==null) k.end = en;
  const r = g('bl-reason'); if(r!==null) k.reason = r;
}
function modalPlan(m){
  const c = S.config, p = m.p;
  return '<form id="plan-form" class="stack" novalidate>'+
    '<div class="row between"><h2 id="m-title">'+(m.isNew?'Novo plano':'Editar plano')+'</h2><button type="button" class="btn btn-sm btn-ghost" data-act="close">Fechar</button></div>'+
    '<div class="field"><label for="p-name">Nome do plano</label><input id="p-name" type="text" value="'+esc(p.name)+'" placeholder="Ex.: Clube Corte"'+(m.isNew?' autofocus':'')+'></div>'+
    '<div class="grid2"><div class="field"><label for="p-price">Mensalidade R$</label><input id="p-price" type="number" min="0" step="1" inputmode="decimal" value="'+esc(p.price)+'"></div>'+
    '<div class="field"><label for="p-uses">Vezes por mês</label><input id="p-uses" type="number" min="1" step="1" inputmode="numeric" value="'+esc(p.uses)+'"></div></div>'+
    '<fieldset style="border:none;padding:0;margin:0"><legend class="lbl">Serviços que podem ser usados pelo plano</legend><div class="checks">'+
      c.services.map(s => '<label class="check"><input type="checkbox" class="p-svc" value="'+esc(s.id)+'"'+((p.serviceIds||[]).indexOf(s.id)>=0?' checked':'')+'> '+esc(s.name)+' <span class="muted small">('+money(s.price)+')</span></label>').join('')+'</div></fieldset>'+
    '<p class="muted tiny" style="margin:0">Cada agendamento pelo plano gasta 1 uso do mês, seja qual for o serviço escolhido.</p>'+
    '<p id="p-err" class="err" style="margin:0">'+esc(m.error||'')+'</p>'+
    '<button type="submit" class="btn btn-primary btn-block">Salvar plano</button>'+
    (m.isNew?'':'<button type="button" class="btn btn-danger btn-block" data-act="delPlan">'+(m.delArmed?'Toque de novo para excluir':'Excluir plano')+'</button>')+'</form>';
}
function modalSub(m){
  const c = S.config, s = m.s;
  const taken = c.subs.filter(x => x.active!==false && x.id!==s.id).map(x => x.clientId);
  const opts = c.fixedClients.filter(f => taken.indexOf(f.id)<0).sort((a,z) => String(a.name).localeCompare(String(z.name)));
  return '<form id="sub-form" class="stack" novalidate>'+
    '<div class="row between"><h2 id="m-title">'+(m.isNew?'Novo assinante':'Editar assinatura')+'</h2><button type="button" class="btn btn-sm btn-ghost" data-act="close">Fechar</button></div>'+
    '<div class="field"><label for="s-cli">Cliente fixo</label><select id="s-cli">'+(opts.length?'':'<option value="">Todos os clientes fixos já assinam</option>')+
      opts.map(f => '<option value="'+esc(f.id)+'"'+(s.clientId===f.id?' selected':'')+'>'+esc(f.name)+'</option>').join('')+'</select></div>'+
    '<div class="field"><label for="s-plan">Plano</label><select id="s-plan">'+c.plans.map(p => '<option value="'+esc(p.id)+'"'+(s.planId===p.id?' selected':'')+'>'+esc(p.name)+' · '+money(p.price)+'/mês · '+esc(p.uses)+'x</option>').join('')+'</select></div>'+
    '<div class="field"><label for="s-start">Início</label><input id="s-start" type="date" value="'+esc(s.start)+'"></div>'+
    '<p id="s-err" class="err" style="margin:0">'+esc(m.error||'')+'</p>'+
    '<button type="submit" class="btn btn-primary btn-block">Salvar</button>'+
    (m.isNew?'':'<button type="button" class="btn btn-danger btn-block" data-act="delSub">'+(m.delArmed?'Toque de novo para encerrar':'Encerrar assinatura')+'</button>')+'</form>';
}
function readFixed(m){ const g = id => (document.getElementById(id)||{}).value; const f = m.f; const n = g('f-name'); if(n!=null){ f.name = n; f.phone = g('f-phone'); f.note = g('f-note'); f.birthday = g('f-bday'); } }
function readCombo(m){
  const k = m.k; const n = document.getElementById('k-name'); if(!n) return;
  k.name = n.value; k.dur = document.getElementById('k-dur').value; k.price = document.getElementById('k-price').value;
  k.items = Array.prototype.map.call(document.querySelectorAll('.k-svc:checked'), e => e.value);
  const sc = document.querySelector('input[name="k-scope"]:checked'); if(sc) k.scope = sc.value;
  if(document.querySelector('.k-cli')) k.clientIds = Array.prototype.map.call(document.querySelectorAll('.k-cli:checked'), e => e.value);
}
function modalMsgs(m){
  const b = S.bookings.find(x => x.id===m.id); if(!b) return '';
  const kinds = b.status==='cancelado' ? [['cancelamento','Cancelamento']] : [['confirmacao','Confirmação'],['lembrete','Lembrete 1 dia antes'],['lembrete_hora','Lembrete perto do horário'],['remarcacao','Remarcação'],['obrigado','Agradecimento após o corte'],['cancelamento','Cancelamento']];
  const has = !!waNum(b.clientPhone);
  return '<div class="stack"><div class="row between"><h2 id="m-title">Mensagem para '+esc(firstName(b.clientName))+'</h2><button type="button" class="btn btn-sm btn-ghost" data-act="close" autofocus>Fechar</button></div>'+
    (has?'<p class="muted small" style="margin:0">Abre o WhatsApp com o texto pronto para '+esc(b.clientPhone)+'.</p>':'<p class="err" style="margin:0">Este cliente não tem WhatsApp cadastrado. Edite o agendamento para adicionar.</p>')+
    kinds.map(k => { const t = msgFor(k[0], b); const l = waLink(b.clientPhone, t);
      return '<div class="msg"><b class="small">'+k[1]+'</b><p>'+esc(t)+'</p><div class="row">'+
        (l?'<a class="btn btn-sm btn-primary" href="'+esc(l)+'" target="_blank" rel="noopener"'+(['lembrete','lembrete_hora','obrigado'].indexOf(k[0])>=0?' data-mark="msg" data-id="'+esc(b.id)+'" data-k="'+k[0]+'"':'')+'>'+waIcon()+' Abrir no WhatsApp</a>':'')+
        '<button type="button" class="btn btn-sm" data-act="copy" data-kind="'+k[0]+'" data-id="'+esc(b.id)+'">Copiar texto</button></div></div>'; }).join('')+
    '</div>';
}


/* ---------- dados de exemplo (para quem quer ver o sistema funcionando) ---------- */
function loadDemo(){
  const t = today(), now = new Date();
  const bd = pad(now.getDate())+'/'+pad(now.getMonth()+1);
  const hours = []; for(let i=0;i<7;i++) hours.push({open:true, start:'09:00', end:'19:00', lunch:true, ls:'12:00', le:'13:00'});
  const cfg = normalize({
    v:1, team:true, step:'auto', stepV:2, returnDays:20, cancelDays:1, allowClientChange:true,
    shop:{name:'Barbearia Navalha', phone:'(11) 90000-0000', cep:'01310-100', street:'Av. Paulista', number:'1000', district:'Bela Vista', city:'São Paulo', uf:'SP'},
    staff:[{id:'owner', name:'Rafael', active:true, offDays:[]}, {id:'f1', name:'Carlos', active:true, offDays:[]}],
    services:[{id:'s1',name:'Corte',dur:60,price:45},{id:'s2',name:'Barba',dur:60,price:35},{id:'s3',name:'Corte + Barba',dur:60,price:70},{id:'s4',name:'Pigmentação',dur:60,price:50}],
    hours: hours,
    fixedClients:[
      {id:'c1', name:'Marcos Lima', phone:'(11) 98111-2233', birthday:bd, note:'Degradê baixo, a cada 15 dias'},
      {id:'c2', name:'André Costa', phone:'(11) 98222-3344', birthday:'', note:''},
      {id:'c3', name:'Diego Martins', phone:'(11) 98333-4455', birthday:'', note:'Prefere o Carlos'}
    ],
    plans:[{id:'p1', name:'Clube Corte', price:150, uses:4, serviceIds:['s1','s3']}],
    subs:[
      {id:'a1', clientId:'c1', planId:'p1', start:addDays(t,-60), active:true, paid:{[monthKey(t)]:true}},
      {id:'a2', clientId:'c2', planId:'p1', start:addDays(t,-30), active:true, paid:{}},
      {id:'a3', clientId:'c3', planId:'p1', start:addDays(t,-45), active:true, paid:{[monthKey(t)]:true}}
    ]
  });
  S.config = cfg;
  const old = new Date(Date.now()-3*86400000).toISOString();
  const mk = (name, phone, svc, staff, date, start, extra) => Object.assign(
    buildBooking({id:uid('b'), status:'agendado', origin:'cliente', createdAt:old}, {clientName:name, clientPhone:phone, serviceId:svc, staffId:staff, date:date, start:start, status:'agendado'}), extra||{});
  const t1 = addDays(t,1);
  const list = [
    mk('Marcos Lima', '(11) 98111-2233', 'plan:a1:s1', 'owner', t, '09:00', {subId:'a1'}),
    mk('João Pedro', '(11) 98444-5566', 's3', 'owner', t, '10:00'),
    mk('Lucas Ferreira', '(11) 98555-6677', 's2', 'f1', t, '11:00'),
    mk('Gabriel Souza', '(11) 98666-7788', 's1', 'f1', t, '14:00'),
    mk('Diego Martins', '(11) 98333-4455', 'plan:a3:s3', 'f1', t, '15:00', {subId:'a3'}),
    mk('Thiago Rocha', '(11) 98777-8899', 's4', 'owner', t, '16:00'),
    mk('Paulo Henrique', '(11) 98888-9900', 's1', 'owner', t1, '09:00'),
    mk('Vinícius Alves', '(11) 98999-0011', 's3', 'f1', t1, '10:00'),
    mk('André Costa', '(11) 98222-3344', 'plan:a2:s1', 'owner', t1, '11:00', {subId:'a2'}),
    mk('Felipe Ramos', '(11) 97111-2233', 's1', 'owner', addDays(t,-25), '10:00', {status:'concluido'}),
    mk('Bruno Lima', '(11) 97222-3344', 's3', 'f1', addDays(t,-31), '15:00', {status:'concluido'}),
    mk('Felipe Ramos', '(11) 97111-2233', 's1', 'owner', addDays(t,-52), '10:00', {status:'concluido'})
  ];
  const wl = [{id:uid('w'), date:t1, period:'tarde', serviceId:'s1', serviceName:'Corte', staffId:'any', name:'Ricardo Alves', phone:'(11) 97333-4455', status:'aguardando', createdAt:old}];
  S.bookings = list; S.waitlist = wl;
  if(cloud()) migrateToCloud(cfg, list, wl); else lsSave();
  S.view = 'agenda'; S.date = t; S.modal = null; S.draft = null; S.staffFilter = 'all';
  if(location.hash) location.hash = '';
  render(); window.scrollTo(0,0);
  toast('Dados de exemplo carregados');
}

/* ---------- ações ---------- */
let toastT = null;
function toast(t){ const el = document.getElementById('toast'); el.textContent = t; el.style.display='block'; clearTimeout(toastT); toastT = setTimeout(() => { el.style.display='none'; }, 2600); }

function newBookingDraft(){
  const c = S.config; const svc = c.services[0]; const staff = activeStaff();
  const sid = S.staffFilter!=='all' ? S.staffFilter : (staff[0] ? staff[0].id : 'owner');
  const slots = svc ? freeSlots(S.date, Number(svc.dur)||30, sid) : [];
  return { b:{id:uid('b'), clientName:'', clientPhone:'', serviceId: svc?svc.id:'', staffId:sid, date:S.date, start: slots[0]?slots[0].t:'09:00', status:'agendado', origin:'dono'},
           isNew:true, hint: slots.length ? 'Próximos horários livres: '+slots.slice(0,6).map(s=>s.t).join(', ') : '' };
}
function buildBooking(base, f){
  const c = S.config;
  const svc = findOffer(f.serviceId) || Object.assign({kind:'service'}, c.services[0]);
  const dur = Number(svc.dur)||30;
  const start = f.start;
  const fx = fixedByPhone(f.clientPhone);
  return Object.assign({}, base, {
    clientName: String(f.clientName||'').trim(), clientPhone: String(f.clientPhone||'').trim(),
    serviceId: svc.id, serviceName: svc.name, serviceKind: svc.kind, price: Number(svc.price)||0, dur: dur,
    fixedClientId: fx ? fx.id : null, subId: svc.kind==='plan' ? svc.subId : null,
    staffId: f.staffId, staffName: staffName(f.staffId),
    date: f.date, start: start, end: toHM(toMin(start)+dur), status: f.status || base.status || 'agendado',
    updatedAt: new Date().toISOString(), createdAt: base.createdAt || new Date().toISOString()
  });
}

const ACT = {
  loadDemo: () => loadDemo(),
  tab: el => go(el.dataset.v),
  day: el => { S.date = addDays(S.date, Number(el.dataset.d)); render(); },
  today: () => { S.date = today(); render(); },
  staffFilter: el => { S.staffFilter = el.dataset.id; render(); },
  newBooking: () => { if(!S.config.services.length){ toast('Cadastre um serviço em Ajustes'); return; } S.modal = Object.assign({type:'edit'}, newBookingDraft()); render(); },
  edit: el => { const b = S.bookings.find(x => x.id===el.dataset.id); if(!b) return; S.modal = {type:'edit', b:clone(b), isNew:false}; render(); },
  msgs: el => { S.modal = {type:'msgs', id:el.dataset.id}; render(); },
  close: () => { S.modal = null; render(); },
  closeBack: (el,e) => { if(e.target===el){ S.modal = null; render(); } },
  delBooking: () => { const m = S.modal; if(!m.delArmed){ readModalInto(m); m.delArmed = true; render(); return; } const id = m.b.id; S.modal = null; deleteBooking(id); toast('Agendamento excluído'); },
  copy: el => { const b = S.bookings.find(x => x.id===el.dataset.id); if(!b) return; const t = msgFor(el.dataset.kind, b);
    try{ navigator.clipboard.writeText(t).then(() => toast('Texto copiado'), () => toast('Não deu para copiar')); }catch(e){ toast('Não deu para copiar'); } },
  addService: () => { syncDraft(); S.draft.services.push({id:uid('s'), name:'', dur:30, price:0}); render(); },
  rmService: el => { syncDraft(); S.draft.services.splice(Number(el.dataset.i),1); render(); },
  addStaff: () => { syncDraft(); S.draft.staff.push({id:uid('f'), name:'', active:true}); render(); },
  rmStaff: el => { syncDraft(); S.draft.staff.splice(Number(el.dataset.i),1); render(); },
  tplReset: el => { syncDraft(); S.draft.templates[el.dataset.k] = DEFAULT_TPL[el.dataset.k]; render(); toast('Mensagem padrão restaurada (salve para aplicar)'); },
  cepLookup: () => { const el = document.getElementById('c-cep'); const d = digits(el ? el.value : ''); if(d.length!==8){ S.cepMsg = 'Digite os 8 números do CEP.'; S.cepErr = true; syncDraft(); render(); return; } lookupCep(d); },
  newFixed: () => { S.modal = {type:'fixed', isNew:true, f:{id:uid('c'), name:'', phone:'', note:''}}; render(); },
  editFixed: el => { const f = S.config.fixedClients.find(x => x.id===el.dataset.id); if(!f) return; S.modal = {type:'fixed', isNew:false, f:clone(f)}; render(); },
  delFixed: () => {
    const m = S.modal; if(!m.delArmed){ readFixed(m); m.delArmed = true; render(); return; }
    const cfg = clone(S.config); const id = m.f.id;
    cfg.fixedClients = cfg.fixedClients.filter(x => x.id!==id);
    cfg.combos.forEach(k => { k.clientIds = (k.clientIds||[]).filter(x => x!==id); });
    S.modal = null; saveConfig(cfg); toast('Cliente fixo removido');
  },
  bookFixed: el => {
    const f = S.config.fixedClients.find(x => x.id===el.dataset.id); if(!f || !S.config.services.length) return;
    const d = newBookingDraft(); d.b.clientName = f.name; d.b.clientPhone = f.phone; d.b.fixedSel = f.id; d.isNew = true;
    S.modal = Object.assign({type:'edit'}, d); render();
  },
  newCombo: () => { if(!S.config.fixedClients.length) return; S.modal = {type:'combo', isNew:true, k:{id:uid('k'), name:'', items:[], dur:'', price:'', scope:'all', clientIds:[]}}; render(); },
  editCombo: el => { const k = S.config.combos.find(x => x.id===el.dataset.id); if(!k) return; S.modal = {type:'combo', isNew:false, k:clone(k)}; render(); },
  newBlock: () => { S.modal = {type:'block', k:{id:uid('x'), staffId: S.config.team && S.staffFilter!=='all' ? S.staffFilter : 'all', allDay:true, from:S.date, to:S.date, start:'12:00', end:'14:00', reason:''}}; render(); },
  rmBlock: el => { const id = el.dataset.id; if(S.armed!=='b'+id){ S.armed = 'b'+id; render(); return; } S.armed = ''; updateConfig(cfg => { cfg.blocks = cfg.blocks.filter(x => x.id!==id); }); toast('Bloqueio removido'); },
  rmWait: el => { const id = el.dataset.id; if(S.armed!=='w'+id){ S.armed = 'w'+id; render(); return; } S.armed = ''; deleteWait(id); toast('Removido da lista de espera'); },
  bookWait: el => {
    const w = S.waitlist.find(x => x.id===el.dataset.id); if(!w || !S.config.services.length) return;
    const d = newBookingDraft(); d.b.clientName = w.name; d.b.clientPhone = w.phone; d.b.date = w.date;
    if(findOffer(w.serviceId)) d.b.serviceId = w.serviceId;
    if(S.config.team && w.staffId && w.staffId!=='any') d.b.staffId = w.staffId;
    const off = findOffer(d.b.serviceId); const slots = off ? freeSlots(w.date, Number(off.dur)||30, d.b.staffId) : [];
    if(slots.length){ d.b.start = slots[0].t; d.hint = 'Horários livres: '+slots.slice(0,6).map(s => s.t).join(', '); } else d.hint = 'Nenhum horário livre nesse dia por enquanto.';
    S.modal = Object.assign({type:'edit', waitId:w.id}, d); render();
  },
  newPlan: () => { S.modal = {type:'plan', isNew:true, p:{id:uid('p'), name:'', price:'', uses:4, serviceIds: S.config.services[0] ? [S.config.services[0].id] : []}}; render(); },
  editPlan: el => { const p = S.config.plans.find(x => x.id===el.dataset.id); if(!p) return; S.modal = {type:'plan', isNew:false, p:clone(p)}; render(); },
  delPlan: () => {
    const m = S.modal;
    if(S.config.subs.some(s => s.planId===m.p.id && s.active!==false)){ m.error = 'Esse plano tem assinantes ativos. Encerre ou mude as assinaturas antes.'; render(); return; }
    if(!m.delArmed){ m.delArmed = true; render(); return; }
    S.modal = null; updateConfig(cfg => { cfg.plans = cfg.plans.filter(x => x.id!==m.p.id); }); toast('Plano excluído');
  },
  newSub: () => { const c = S.config; S.modal = {type:'sub', isNew:true, s:{id:uid('a'), clientId:'', planId: c.plans[0] ? c.plans[0].id : '', start: today(), active:true, paid:{}}}; render(); },
  editSub: el => { const s = S.config.subs.find(x => x.id===el.dataset.id); if(!s) return; S.modal = {type:'sub', isNew:false, s:clone(s)}; render(); },
  delSub: () => { const m = S.modal; if(!m.delArmed){ m.delArmed = true; render(); return; } S.modal = null; updateConfig(cfg => { cfg.subs = cfg.subs.filter(x => x.id!==m.s.id); }); toast('Assinatura encerrada'); },
  togglePaid: el => { const mk = monthKey(today()); updateConfig(cfg => { const s = cfg.subs.find(x => x.id===el.dataset.id); if(!s) return; s.paid = s.paid || {}; s.paid[mk] = !s.paid[mk]; }); },
  bkMode: el => { S.bk.mode = el.dataset.m; S.bk.msg = ''; S.bk.resched = null; S.bk.cancelArm = ''; if(S.bk.mode==='meus' && normPhone(S.bk.phone).length>=10) S.bk.found = true; render(); },
  bkFind: () => { const el = document.getElementById('bk-phone'); if(el) S.bk.phone = el.value; S.bk.found = true; S.bk.msg = ''; S.bk.resched = null; render(); },
  rsStart: el => { S.bk.resched = {id:el.dataset.id, date:null, time:null, error:''}; S.bk.cancelArm = ''; S.bk.msg = ''; render(); },
  rsDay: el => { S.bk.resched.date = el.dataset.d; S.bk.resched.time = null; S.bk.resched.error = ''; render(); },
  rsTime: el => { S.bk.resched.time = el.dataset.t; S.bk.resched.error = ''; render(); },
  rsBack: () => { S.bk.resched = null; render(); },
  rsConfirm: () => {
    const r = S.bk.resched; const x = S.bookings.find(b => b.id===r.id); if(!x || !r.date || !r.time) return;
    if(!canClientChange(x)){ r.error = 'O prazo para remarcar este horário já passou.'; render(); return; }
    const dur = bookingDur(x); const a = toMin(r.time);
    if(!isFree(r.date, a, a+dur, x.staffId, x.id)){ r.error = 'Esse horário acabou de ser ocupado. Escolha outro.'; r.time = null; render(); return; }
    if(x.serviceKind==='plan'){ const sub = S.config.subs.find(s => s.id===x.subId); if(sub && planLeft(sub, monthKey(r.date), x.id)<=0){ r.error = 'Seus usos do clube em '+monthLabel(monthKey(r.date))+' já acabaram.'; render(); return; } }
    const nb = Object.assign({}, x, {date:r.date, start:r.time, end:toHM(a+dur), dur:dur, status:'agendado', changedBy:'cliente', sent:{}, autoStatus:null, updatedAt:new Date().toISOString()});
    S.bk.resched = null; S.bk.msg = 'Horário remarcado para '+fmtLong(r.date)+' às '+r.time+'.'; saveBooking(nb);
  },
  clCancel: el => {
    const id = el.dataset.id; const x = S.bookings.find(b => b.id===id); if(!x) return;
    if(S.bk.cancelArm!==id){ S.bk.cancelArm = id; render(); return; }
    if(!canClientChange(x)){ S.bk.msg = 'O prazo para cancelar este horário já passou.'; render(); return; }
    S.bk.cancelArm = ''; S.bk.msg = 'Horário de '+fmtLong(x.date)+' às '+x.start+' cancelado.';
    saveBooking(Object.assign({}, x, {status:'cancelado', changedBy:'cliente', updatedAt:new Date().toISOString()}));
  },
  waitOpen: () => { S.bk.waitOpen = true; S.bk.waitErr = ''; render(); },
  waitPeriod: el => { S.bk.waitPeriod = el.dataset.p; render(); },
  waitJoin: () => {
    const b = S.bk; const off = findOffer(b.serviceId);
    if(!b.name.trim() || normPhone(b.phone).length<10){ b.waitErr = 'Preencha seu nome e WhatsApp no passo 1.'; render(); return; }
    if(S.waitlist.some(w => w.date===b.date && normPhone(w.phone)===normPhone(b.phone) && w.status!=='resolvido')){ b.waitErr = 'Você já está na lista de espera deste dia.'; render(); return; }
    const w = {id:uid('w'), date:b.date, period:b.waitPeriod, serviceId: off?off.id:'', serviceName: off?off.name:'', staffId: b.staffId||'any',
      name:b.name.trim(), phone:b.phone.trim(), status:'aguardando', createdAt:new Date().toISOString()};
    b.waitDone = w; b.waitOpen = false; saveWait(w);
  },
  skipMsg: el => { markSent(el.dataset.id, el.dataset.k, 'skip'); toast('Mensagem dispensada'); },
  mSlots: () => { const m = S.modal; if(!m) return; readModalInto(m); m.custom = false; m.touched = true; render(); },
  delCombo: () => {
    const m = S.modal; if(!m.delArmed){ readCombo(m); m.delArmed = true; render(); return; }
    const cfg = clone(S.config); cfg.combos = cfg.combos.filter(x => x.id!==m.k.id);
    S.modal = null; saveConfig(cfg); toast('Combo excluído');
  },
  saveConfig: () => {
    syncDraft(); const d = S.draft; const errEl = document.getElementById('cfg-err');
    d.shop.name = String(d.shop.name||'').trim();
    d.shop.uf = String(d.shop.uf||'').trim().toUpperCase();
    const okSvc = id => d.services.some(s => s.id===id && String(s.name||'').trim());
    d.shop.street = String(d.shop.street||'').trim();
    d.shop.address = d.shop.street ? fullAddress(d.shop) : '';
    Object.keys(DEFAULT_TPL).forEach(k => { if(!String(d.templates[k]||'').trim()) d.templates[k] = DEFAULT_TPL[k]; });
    d.services = d.services.filter(s => String(s.name||'').trim());
    d.services.forEach(s => { s.name = s.name.trim(); s.dur = Math.max(5, Number(s.dur)||30); s.price = Math.max(0, Number(s.price)||0); });
    d.staff = d.staff.filter(s => s.id==='owner' || String(s.name||'').trim());
    d.returnDays = Math.max(1, Number(d.returnDays)||20); d.step = d.step==='auto' ? 'auto' : (Number(d.step)||30);
    let err = '';
    if(!d.shop.name) err = 'Informe o nome da barbearia.';
    else if(!d.services.length) err = 'Cadastre pelo menos um serviço.';
    else if(!String((d.staff.find(s=>s.id==='owner')||{}).name||'').trim()) err = 'Informe seu nome em Equipe.';
    else if(d.hours.some(h => h.open && toMin(h.end)<=toMin(h.start))) err = 'Confira os horários: o fechamento precisa ser depois da abertura.';
    if(err){ if(errEl) errEl.textContent = err; toast(err); return; }
    d.cancelDays = Math.max(0, Math.round(Number(d.cancelDays)||0));
    d.auto.tolerance = Math.max(0, Math.round(Number(d.auto.tolerance)||0)); d.auto.hourBefore = Math.max(1, Math.round(Number(d.auto.hourBefore)||1));
    d.bill.dueDay = Math.min(28, Math.max(1, Math.round(Number(d.bill.dueDay)||10)));
    ['before','repeat','blockAfter'].forEach(k => { d.bill[k] = Math.max(0, Math.round(Number(d.bill[k])||0)); });
    const cfg = clone(S.config);
    SETTINGS_KEYS.forEach(k => { if(d[k]!==undefined) cfg[k] = clone(d[k]); });
    cfg.combos.forEach(k => { k.items = (k.items||[]).filter(okSvc); });
    cfg.plans.forEach(p => { p.serviceIds = (p.serviceIds||[]).filter(okSvc); });
    saveConfig(cfg); S.view = 'agenda'; S.draft = null; render(); toast('Ajustes salvos'); window.scrollTo(0,0);
  },
  wipe: () => { if(!S.wipeArmed){ syncDraft(); S.wipeArmed = true; render(); return; } S.wipeArmed = false; syncDraft(); wipeBookings(); },
  bkSvc: el => { S.bk.serviceId = el.dataset.id; S.bk.time = null; S.bk.error=''; S.bk.waitErr=''; render(); },
  bkStaff: el => { S.bk.staffId = el.dataset.id; S.bk.time = null; S.bk.error=''; S.bk.waitErr=''; render(); },
  bkDay: el => { S.bk.date = el.dataset.d; S.bk.time = null; S.bk.error=''; S.bk.waitOpen = false; S.bk.waitErr=''; render(); },
  bkTime: el => { S.bk.time = el.dataset.t; S.bk.slotStaff = el.dataset.staff; S.bk.error=''; render(); },
  bkAgain: () => { resetBk(); render(); window.scrollTo(0,0); },
  bkConfirm: () => {
    const b = S.bk, c = S.config;
    let svc = findOffer(b.serviceId);
    if(!svc || !b.date || !b.time){ b.error = 'Escolha serviço, dia e horário.'; render(); return; }
    const oe = offerError(svc, b.phone, b.date); if(oe){ b.error = oe; render(); return; }
    if(!b.name.trim()){ b.error = 'Informe seu nome.'; render(); return; }
    if(digits(b.phone).length<10){ b.error = 'Informe seu WhatsApp com DDD.'; render(); return; }
    const bd = parseBday(b.birthday);
    if(bd===null){ b.error = 'Aniversário inválido. Use dia/mês, ex.: 05/03 (ou deixe em branco).'; render(); return; }
    b.birthday = bd;
    const dur = Number(svc.dur)||30; const a = toMin(b.time);
    const staffId = b.slotStaff || 'owner';
    if(!isFree(b.date, a, a+dur, staffId)){ b.error = 'Esse horário acabou de ser ocupado. Escolha outro.'; b.time = null; render(); return; }
    const nb = buildBooking({id:uid('b'), status:'agendado', origin:'cliente'}, {clientName:b.name, clientPhone:b.phone, serviceId:svc.id, staffId:staffId, date:b.date, start:b.time, status:'agendado'});
    if(bd) nb.clientBirthday = bd;
    b.done = nb; saveBooking(nb); window.scrollTo(0,0);
    const fx = fixedByPhone(b.phone);
    if(bd && fx && !fx.birthday) updateConfig(cfg => { const f = cfg.fixedClients.find(x => x.id===fx.id); if(f) f.birthday = bd; });
  }
};
function readModalInto(m){
  const g = id => { const el = document.getElementById(id); return el ? el.value : null; };
  m.b.clientName = g('m-name') ?? m.b.clientName; m.b.clientPhone = g('m-phone') ?? m.b.clientPhone;
  m.b.serviceId = g('m-svc') ?? m.b.serviceId; const st = g('m-staff'); if(st) m.b.staffId = st;
  m.b.date = g('m-date') || m.b.date; m.b.status = g('m-status') || m.b.status;
  const tm = g('m-time');
  if(tm==='__custom') m.custom = true; else if(tm) m.b.start = tm;
  const fx = g('m-fixed'); if(fx!==null) m.b.fixedSel = fx;
}
async function lookupCep(cep){
  if(!S.draft) return;
  syncDraft(); S.lastCep = cep; S.cepMsg = 'Buscando endereço…'; S.cepErr = false; render();
  let msg = '', err = false, data = null;
  try{
    const ctrl = typeof AbortController!=='undefined' ? new AbortController() : null;
    const tm = setTimeout(() => { if(ctrl) ctrl.abort(); }, 7000);
    const r = await fetch('https://viacep.com.br/ws/'+cep+'/json/', ctrl ? {signal:ctrl.signal} : {});
    clearTimeout(tm);
    data = await r.json();
    if(data.erro){ msg = 'CEP não encontrado. Confira os números ou preencha o endereço manualmente.'; err = true; data = null; }
  }catch(e){ msg = 'Não foi possível buscar o CEP agora (sem internet ou busca bloqueada nesta visualização). Preencha o endereço manualmente.'; err = true; }
  if(!S.draft || S.view!=='config') return;
  syncDraft();
  if(data){
    Object.assign(S.draft.shop, {cep: cep.slice(0,5)+'-'+cep.slice(5), street: data.logradouro||'', district: data.bairro||'', city: data.localidade||'', uf: data.uf||''});
    msg = data.logradouro ? 'Endereço encontrado. Agora é só colocar o número.' : 'CEP de cidade inteira: preencha a rua e o bairro.';
  }
  S.cepMsg = msg; S.cepErr = err; render();
  if(data){ const n = document.getElementById(data.logradouro ? 'c-num' : 'c-street'); if(n) n.focus(); }
}

function markSent(id, k, val){
  const b = S.bookings.find(x => x.id===id); if(!b) return;
  const sent = Object.assign({}, b.sent||{}); sent[k] = val;
  saveBooking(Object.assign({}, b, {sent:sent}));
}
function waitToast(date){
  const n = S.waitlist.filter(w => w.date===date && w.status==='aguardando').length;
  if(n) setTimeout(() => toast('Vaga aberta! '+n+' pessoa'+(n>1?'s':'')+' na lista de espera de '+fmtShort(date)), 1200);
}
document.addEventListener('click', e => {
  const mk = e.target.closest('a[data-mark]');
  if(mk){
    const id = mk.dataset.id;
    if(mk.dataset.mark==='bday'){ const yr = today().slice(0,4); setTimeout(() => updateConfig(cfg => { cfg.bdaySent = cfg.bdaySent || {}; cfg.bdaySent[id] = yr; }), 300); }
    if(mk.dataset.mark==='msg'){ const k = mk.dataset.k; setTimeout(() => markSent(id, k, new Date().toISOString()), 300); }
    if(mk.dataset.mark==='bill'){ const st = mk.dataset.st, mo = monthKey(today()); setTimeout(() => updateConfig(cfg => { const s = cfg.subs.find(x => x.id===id); if(!s) return; s.bill = s.bill || {}; s.bill[mo] = s.bill[mo] || {}; s.bill[mo][st] = today(); }), 300); }
    if(mk.dataset.mark==='wait'){ const w = S.waitlist.find(x => x.id===id); if(w && w.status==='aguardando') setTimeout(() => saveWait(Object.assign({}, w, {status:'avisado', notifiedAt:new Date().toISOString()})), 300); }
    return;
  }
  const el = e.target.closest('[data-act]'); if(!el) return;
  if(el.dataset.act==='closeBack'){ if(e.target===el){ S.modal = null; render(); } return; }
  const f = ACT[el.dataset.act]; if(!f || el.tagName==='A') return;
  e.preventDefault(); f(el, e);
});
document.addEventListener('change', e => {
  const el = e.target;
  if(el.dataset.change==='status'){
    const b = S.bookings.find(x => x.id===el.dataset.id); if(!b) return;
    saveBooking(Object.assign({}, b, {status:el.value, autoStatus:null, changedBy: el.value==='cancelado' ? 'barbearia' : (b.changedBy||null), updatedAt:new Date().toISOString()}));
    toast('Status: '+STATUS[el.value][0]);
    if(el.value==='cancelado') waitToast(b.date);
  } else if(el.dataset.change==='pickDate'){
    if(el.value){ S.date = el.value; render(); }
  } else if(el.dataset.change==='mFixed'){
    const m = S.modal; if(!m) return; readModalInto(m);
    const f = S.config.fixedClients.find(x => x.id===el.value);
    if(f){ m.b.clientName = f.name; m.b.clientPhone = f.phone; }
    render();
  } else if(el.dataset.change==='comboRe'){
    const m = S.modal; if(!m) return; readCombo(m); render();
  } else if(el.dataset.change==='mRe'){
    const m = S.modal; if(!m) return;
    if(el.id!=='m-time') m.touched = true;
    readModalInto(m); m.error = ''; render();
  } else if(el.dataset.change==='blockRe'){
    const m = S.modal; if(!m) return; readBlock(m); render();
  } else if(el.dataset.rerender){ syncDraft(); render(); }
});
document.addEventListener('input', e => {
  const el = e.target; const k = el.dataset.input;
  if(k==='bkName') S.bk.name = el.value;
  else if(k==='bkPhoneQuiet'){ S.bk.phone = el.value; }
  else if(k==='bkBday'){ S.bk.birthday = el.value; }
  else if(k==='bkPhone'){
    S.bk.phone = el.value;
    const kc = knownClient(el.value); const id = kc ? kc.key : null;
    if(id!==S.bk.fixedId){
      S.bk.fixedId = id;
      if(kc && !S.bk.name.trim()) S.bk.name = kc.name;
      if(kc && kc.birthday && !String(S.bk.birthday||'').trim()) S.bk.birthday = kc.birthday;
      const pos = el.selectionStart; render();
      const n = document.getElementById('bk-phone'); if(n){ n.focus(); try{ n.setSelectionRange(pos,pos); }catch(_){} }
    }
  }
  else if(k==='cep'){ const d = digits(el.value); if(d.length===8 && d!==S.lastCep) lookupCep(d); }
  else if(k==='csearch'){ S.clientSearch = el.value; const pos = el.selectionStart; render(); const n = document.getElementById('csearch'); if(n){ n.focus(); try{ n.setSelectionRange(pos,pos); }catch(_){} } }
});
document.addEventListener('keydown', e => { if(e.key==='Escape' && S.modal){ S.modal = null; render(); } });
document.addEventListener('submit', e => {
  e.preventDefault();
  if(e.target.id==='ob'){
    const shop = document.getElementById('ob-shop').value.trim();
    const name = document.getElementById('ob-name').value.trim() || 'Eu';
    const phone = document.getElementById('ob-phone').value.trim();
    const team = (document.querySelector('input[name="ob-team"]:checked')||{}).value==='1';
    if(!shop){ document.getElementById('ob-err').textContent = 'Informe o nome da barbearia.'; return; }
    const cfg = { v:1, shop:{name:shop, phone:phone, address:''}, team:team,
      staff:[{id:'owner', name:name, active:true}],
      services:[{id:uid('s'),name:'Corte',dur:60,price:40},{id:uid('s'),name:'Barba',dur:60,price:30},{id:uid('s'),name:'Corte + Barba',dur:60,price:60}],
      hours: defaultHours(), step:'auto', stepV:2, returnDays:20 };
    saveConfig(cfg);
    if(team){ S.view='config'; S.draft = clone(S.config); render(); toast('Agora cadastre seus funcionários'); }
    else toast('Agenda criada!');
  } else if(e.target.id==='fixed-form'){
    const m = S.modal; readFixed(m); const f = m.f;
    f.name = String(f.name||'').trim(); f.phone = String(f.phone||'').trim(); f.note = String(f.note||'').trim();
    let err = '';
    const bd = String(f.birthday||'').trim();
    if(bd){
      const mm = bd.match(/^(\d{1,2})\s*[\/\-.]\s*(\d{1,2})$/) || (digits(bd).length===4 ? [0, digits(bd).slice(0,2), digits(bd).slice(2)] : null);
      const dd = mm ? Number(mm[1]) : 0, mo = mm ? Number(mm[2]) : 0;
      if(!mm || dd<1 || dd>31 || mo<1 || mo>12) err = 'Aniversário inválido. Use dia/mês, ex.: 05/03.';
      else f.birthday = pad(dd)+'/'+pad(mo);
    } else f.birthday = '';
    if(err){}
    else if(!f.name) err = 'Informe o nome.';
    else if(normPhone(f.phone).length<10) err = 'Informe o WhatsApp com DDD.';
    else if(S.config.fixedClients.some(x => x.id!==f.id && normPhone(x.phone)===normPhone(f.phone))) err = 'Já existe um cliente fixo com esse WhatsApp.';
    if(err){ m.error = err; render(); return; }
    const cfg = clone(S.config); const i = cfg.fixedClients.findIndex(x => x.id===f.id);
    if(i>=0) cfg.fixedClients[i] = f; else cfg.fixedClients.push(f);
    S.modal = null; saveConfig(cfg); toast(m.isNew?'Cliente fixo cadastrado':'Cliente fixo salvo');
  } else if(e.target.id==='combo-form'){
    const m = S.modal; readCombo(m); const k = m.k;
    k.name = String(k.name||'').trim();
    const sel = S.config.services.filter(s => k.items.indexOf(s.id)>=0);
    let err = '';
    if(!k.name) err = 'Dê um nome ao combo.';
    else if(!sel.length) err = 'Escolha pelo menos um serviço.';
    else if(k.scope==='some' && !(k.clientIds||[]).length) err = 'Escolha pelo menos um cliente fixo.';
    if(err){ m.error = err; render(); return; }
    k.dur = Number(k.dur) > 0 ? Number(k.dur) : (sel.reduce((a,s) => a+(Number(s.dur)||0),0) || 30);
    k.price = k.price==='' || k.price==null ? sel.reduce((a,s) => a+(Number(s.price)||0),0) : Math.max(0, Number(k.price)||0);
    if(k.scope!=='some') k.clientIds = [];
    const cfg = clone(S.config); const i = cfg.combos.findIndex(x => x.id===k.id);
    if(i>=0) cfg.combos[i] = k; else cfg.combos.push(k);
    S.modal = null; saveConfig(cfg); toast(m.isNew?'Combo criado':'Combo salvo');
  } else if(e.target.id==='edit-form'){
    const m = S.modal; readModalInto(m);
    const b = m.b; const errEl = document.getElementById('m-err');
    if(!String(b.clientName).trim()){ errEl.textContent = 'Informe o nome do cliente.'; return; }
    if(!b.date || !b.start){ errEl.textContent = 'Informe dia e horário.'; return; }
    const off = findOffer(b.serviceId);
    const oe = offerError(off, b.clientPhone, b.date, m.isNew ? null : b.id);
    if(oe){ m.error = oe+(off && off.kind!=='service' ? ' Escolha o cliente fixo certo ou outro serviço.' : ''); render(); return; }
    const old = m.isNew ? null : S.bookings.find(x => x.id===b.id);
    const nb = buildBooking(b, {clientName:b.clientName, clientPhone:b.clientPhone, serviceId:b.serviceId, staffId:b.staffId, date:b.date, start:b.start, status:b.status});
    delete nb.fixedSel;
    if(nb.serviceKind==='plan') nb.subId = off.subId; else delete nb.subId;
    if(nb.status!=='cancelado'){
      const a = toMin(nb.start), z = toMin(nb.end);
      if(hasBookingConflict(nb.date, a, z, nb.staffId, nb.id)){ m.error = 'Conflito: '+(S.config.team?nb.staffName+' já tem':'já existe')+' um cliente nesse horário.'; render(); return; }
      if(isBlocked(nb.date, a, z, nb.staffId) && !m.forceBlock){ m.forceBlock = true; m.error = 'Esse horário está numa folga ou bloqueio. Toque em Salvar de novo para encaixar mesmo assim.'; render(); return; }
    }
    if(old && (old.date!==nb.date || old.start!==nb.start) && nb.status!=='cancelado'){ nb.changedBy = 'barbearia'; nb.sent = {}; nb.autoStatus = null; if(old.status==='cancelado') nb.status = 'agendado'; }
    if(old && nb.status==='cancelado' && old.status!=='cancelado'){ nb.changedBy = 'barbearia'; waitToast(nb.date); }
    S.modal = null; saveBooking(nb); toast(m.isNew?'Agendamento criado':'Agendamento salvo');
    if(m.waitId){ const w = S.waitlist.find(x => x.id===m.waitId); if(w) saveWait(Object.assign({}, w, {status:'resolvido'})); }
    if(nb.date!==S.date){ S.date = nb.date; render(); }
  } else if(e.target.id==='block-form'){
    const m = S.modal; readBlock(m); const k = m.k;
    k.reason = String(k.reason||'').trim();
    if(!k.allDay) k.to = k.from;
    let err = '';
    if(!k.from) err = 'Escolha o dia.';
    else if(k.allDay && k.to && k.to<k.from) err = 'A data final precisa ser depois da inicial.';
    else if(!k.allDay && (!k.start || !k.end || toMin(k.end)<=toMin(k.start))) err = 'O horário final precisa ser depois do inicial.';
    if(err){ m.error = err; render(); return; }
    if(!k.to) k.to = k.from;
    if(!S.config.team) k.staffId = 'all';
    const hit = S.bookings.filter(x => x.status!=='cancelado' && x.date>=k.from && x.date<=k.to && (k.staffId==='all' || x.staffId===k.staffId) && (k.allDay || (toMin(x.start)<toMin(k.end) && toMin(x.end)>toMin(k.start)))).length;
    S.modal = null; updateConfig(cfg => { cfg.blocks.push(k); });
    toast(hit ? 'Bloqueio salvo. Atenção: '+hit+' agendamento'+(hit>1?'s continuam':' continua')+' marcado'+(hit>1?'s':'')+' nesse período.' : 'Bloqueio salvo');
  } else if(e.target.id==='plan-form'){
    const m = S.modal; const p = m.p;
    p.name = document.getElementById('p-name').value.trim();
    p.price = Math.max(0, Number(document.getElementById('p-price').value)||0);
    p.uses = Math.max(1, Math.round(Number(document.getElementById('p-uses').value)||4));
    p.serviceIds = Array.prototype.map.call(document.querySelectorAll('.p-svc:checked'), x => x.value);
    let err = '';
    if(!p.name) err = 'Dê um nome ao plano.';
    else if(!p.serviceIds.length) err = 'Escolha pelo menos um serviço.';
    if(err){ m.error = err; render(); return; }
    S.modal = null; updateConfig(cfg => { const i = cfg.plans.findIndex(x => x.id===p.id); if(i>=0) cfg.plans[i] = p; else cfg.plans.push(p); });
    toast(m.isNew?'Plano criado':'Plano salvo');
  } else if(e.target.id==='sub-form'){
    const m = S.modal; const s = m.s;
    s.clientId = document.getElementById('s-cli').value; s.planId = document.getElementById('s-plan').value; s.start = document.getElementById('s-start').value || today();
    if(!s.clientId){ m.error = 'Escolha o cliente fixo.'; render(); return; }
    if(!s.planId){ m.error = 'Escolha o plano.'; render(); return; }
    S.modal = null; updateConfig(cfg => { const i = cfg.subs.findIndex(x => x.id===s.id); if(i>=0) cfg.subs[i] = s; else cfg.subs.push(s); });
    toast(m.isNew?'Assinante adicionado':'Assinatura salva');
  }
});

/* ---------- início ---------- */
setTimeout(() => { if(!S.ready) fallbackLocal(); }, 4000);
initDb();
let lastSig = '';
function tick(){
  autoAdvance();
  if(!S.ready || !S.config || S.view!=='agenda' || S.modal) return;
  const ae = document.activeElement;
  if(ae && /INPUT|SELECT|TEXTAREA/.test(ae.tagName)) return;
  const sig = queueSig(); if(sig!==lastSig){ lastSig = sig; render(); }
}
setTimeout(tick, 4600);
setInterval(tick, 30000);
})();
