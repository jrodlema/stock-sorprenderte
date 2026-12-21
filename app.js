'use strict';
{
/* =====================================================================
   Stock Sorprenderte
   1. Utilidades      2. Datos (Supabase + cola sin señal)
   3. Pantallas       4. Hojas (ventanas de abajo)
   5. Acciones        6. Inicio y sesión
   ===================================================================== */

/* ---------- 1. utilidades ---------- */
const $=(s,r=document)=>r.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS={get(k,d){try{return JSON.parse(localStorage.getItem('ss.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('ss.'+k,JSON.stringify(v));return true}catch{return false}},del(k){try{localStorage.removeItem('ss.'+k)}catch{}}};
const uuid=()=>crypto.randomUUID?crypto.randomUUID():'10000000-1000-4000-8000-100000000000'.replace(/[018]/g,c=>(c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>c/4).toString(16));
const dots=n=>String(Math.round(n||0)).replace(/\B(?=(\d{3})+(?!\d))/g,'.'),clp=n=>'$'+dots(n);
const int=v=>{const d=String(v).replace(/\D/g,'').slice(0,9);return d?+d:0};
const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const plus=n=>{const d=new Date();return ymd(new Date(d.getFullYear(),d.getMonth(),d.getDate()+n))};
const dia=s=>{if(!s)return'Sin fecha';if(s===plus(0))return'Hoy';if(s===plus(1))return'Mañana';if(s===plus(-1))return'Ayer';const[y,m,d]=s.split('-').map(Number),t=new Date(y,m-1,d).toLocaleDateString('es-CL',{weekday:'long',day:'numeric',month:'long'});return t[0].toUpperCase()+t.slice(1)};
const hhmm=t=>new Date(t).toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit',hour12:false});
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const flat=s=>norm(s).replace(/[^a-z0-9]/g,'');
const LET=['XXS','XS','S','M','L','XL','XXL','XXXL'];
const rank=s=>{const n=parseFloat(String(s).replace(',','.'));if(!isNaN(n))return n;const i=LET.indexOf(s);return i<0?9000:1000+i};
const bySize=(a,b)=>rank(a)-rank(b)||String(a).localeCompare(b);
const pl=(n,a,b)=>n+' '+(n===1?a:b);
const KITS={jeans:{t:'Jeans 36 a 46',s:['36','38','40','42','44','46'],cat:'ropa'},letras:{t:'S a XL',s:['S','M','L','XL'],cat:'ropa'},calzado:{t:'Calzado 35 a 41',s:['35','36','37','38','39','40','41'],cat:'calzado'},unica:{t:'Talla única',s:['Única'],cat:'ropa'}};
const PAYS=['Efectivo','Transferencia','Tarjeta'];
const X='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"><path d="M5 5l14 14M19 5 5 19"/></svg>';
const CAM='<svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linejoin="round"><path d="M4 7h3.500L9 4.500h6L16.500 7H20a1 1 0 0 1 1 1v10.500a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="3.800"/></svg>';
const HANG='<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round"><path d="M9.800 6.800A2.200 2.200 0 1 1 12 9v1.800L21 17H3l9-6.200"/></svg>';
const JEANS='<svg width="190" height="200" viewBox="0 0 190 200" aria-hidden="true"><path d="M48 34h74l22 152h-42L86 92 70 186H26L48 34Z" fill="#3a5a9c"/><path d="M122 34l22 152h-42L86 92l8-58h28Z" fill="#2c477f"/><path d="M47 34h76l2 14H45l2-14Z" fill="#5b7cc0"/><path d="M85 48v30c0 6-6 9-12 9" fill="none" stroke="#e7b15a" stroke-width="2.500" stroke-dasharray="5 4"/><path d="M50 52c4 14 12 19 22 19M120 52c-3 13-10 18-20 19" fill="none" stroke="#e7b15a" stroke-width="2.500" stroke-dasharray="5 4"/><circle cx="85" cy="41" r="4" fill="#e7b15a"/><path d="M29 170h45M99 170h44" stroke="#e7b15a" stroke-width="2.500" stroke-dasharray="5 4"/><path d="M122 42c14 2 22 10 26 22" fill="none" stroke="currentColor" stroke-width="2"/><g transform="rotate(14 150 92)"><path d="M134 72l14-10 14 10v46h-28V72Z" fill="#d4145a"/><circle cx="148" cy="72" r="3.500" fill="#fff"/><text x="148" y="104" text-anchor="middle" fill="#fff" font-family="Barlow Semi Condensed,sans-serif" font-weight="700" font-size="23">38</text></g></svg>';

/* ---------- 2. datos ---------- */
const CFG=window.CONFIG||{};
const cfgOk=/^https?:\/\/[^/]+/.test(CFG.url||'')&&!!CFG.key&&!/TU[-_]/.test(CFG.url+CFG.key);
const BASE=String(CFG.url||'').replace(/\/+$/,'');
const sb=cfgOk&&window.supabase?window.supabase.createClient(BASE,CFG.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false,storageKey:'ss.auth'}}):null;
const fotoUrl=p=>src[p]||BASE+'/storage/v1/object/public/fotos/'+encodeURIComponent(p);
const TB={pi:'productos',pu:'productos',aj:'ajustes',vi:'ventas',vu:'ventas',oi:'pedidos',ou:'pedidos'};

let me=LS.get('me',null);                  // {email}
let srv=LS.get('snap',null)?.srv||null;    // lo último que llegó del servidor
let Q=LS.get('q',[]);                      // cambios por subir, en orden
let S=[];                                  // subidos, esperando que el servidor los muestre
let busy=false,tries=0,slow=false,failLoad=false,since='';
let P=new Map(),prods=[],orders=[],sales=[];

function push(ops){Q.push(...ops);LS.set('q',Q);sched();pump()}
function lost(r){return !r?.status||r.status>=500||r.status===401||r.status===408||r.status===429}
async function send(op){
  const t=sb.from(TB[op.k]);
  const r=op.row?await t.upsert(op.row,{onConflict:'id',ignoreDuplicates:true}):await t.update(op.data).eq('id',op.id);
  if(r.error)throw{status:r.status,code:r.error.code,message:r.error.message};
}
async function pump(){
  if(busy||!sb||!me||!Q.length)return;busy=true;let n=0;
  while(Q.length){
    const op=Q[0];
    try{await send(op);tries=0;Q.shift();LS.set('q',Q);S.push({op,at:Date.now()});n++;if(op.del)sb.storage.from('fotos').remove([op.del]).catch(()=>{})}
    catch(e){
      if(!lost(e)){Q.shift();LS.set('q',Q);sched();toast(e.code==='23505'?'Ese código ya existe en otro producto. Revísalo.':e.status===403?'Tu cuenta no tiene permiso para guardar. Revisa la tabla equipo.':'Un cambio no se pudo guardar. Revisa ese producto.');continue}
      tries++;setTimeout(pump,Math.min(30000,1500*2**tries));break}
  }
  busy=false;sync();if(n)bump(150);
}
async function all(mk){let out=[];for(let i=0;;i+=1000){const r=await mk().range(i,i+999);if(r.error)throw{status:r.status,message:r.error.message};out=out.concat(r.data);if(r.data.length<1000)return out}}
let loading=false,again=false;
async function load(){
  if(!sb||!me)return;if(loading){again=true;return}loading=true;
  const t0=Date.now(),n=new Date();since=ymd(new Date(n.getFullYear(),n.getMonth()-1,1));
  const tm=setTimeout(()=>{slow=true;sync();render()},10000);
  try{
    const[p,s,o,v]=await Promise.all([
      all(()=>sb.from('productos').select('*').order('id')),
      all(()=>sb.from('stock').select('*').order('producto_id').order('talla')),
      all(()=>sb.from('pedidos').select('*').or(`estado.eq.pendiente,creado.gte.${since}`).order('id')),
      all(()=>sb.from('ventas').select('*').gte('fecha',since).order('id'))]);
    srv={p,s,o,v};S=S.filter(x=>x.at>=t0);slow=false;failLoad=false;
    if(!LS.set('snap',{email:me.email,srv}))LS.del('snap');
  }catch(e){failLoad=true;if(e?.status===401)sb.auth.refreshSession().catch(()=>{})}
  finally{clearTimeout(tm);loading=false;sync();sched();if(again){again=false;bump(300)}}
}
let bt=0;const bump=(ms=400)=>{clearTimeout(bt);bt=setTimeout(load,ms)};

function build(){
  const d=srv||{p:[],s:[],o:[],v:[]},ops=[...S.map(x=>x.op),...Q];
  const pm=new Map(d.p.map(p=>[p.id,{...p}])),om=new Map(d.o.map(o=>[o.id,{...o}])),vm=new Map(d.v.map(v=>[v.id,{...v}])),st={};
  const add=(p,s,n)=>{const m=st[p]??={};m[s]=(m[s]||0)+n};
  for(const r of d.s)add(r.producto_id,r.talla,r.cantidad);
  for(const op of ops){
    if(op.k==='pi'){if(!pm.has(op.row.id))pm.set(op.row.id,{...op.row})}
    else if(op.k==='pu'){const p=pm.get(op.id);if(p)Object.assign(p,op.data)}
    else if(op.k==='aj')add(op.row.producto_id,op.row.talla,op.row.delta);
    else if(op.k==='oi'){if(!om.has(op.row.id))om.set(op.row.id,{...op.row})}
    else if(op.k==='ou'){const o=om.get(op.id);if(o)Object.assign(o,op.data)}
    else if(op.k==='vi'){if(!vm.has(op.row.id)){vm.set(op.row.id,{...op.row,anulada:false});for(const i of op.row.items)add(i.p,i.s,-i.q);const o=om.get(op.row.pedido_id);if(o)o.estado='entregado'}}
    else if(op.k==='vu'){const v=vm.get(op.id);if(!v)continue;if(op.data.anulada&&!v.anulada){for(const i of v.items)add(i.p,i.s,i.q);const o=om.get(v.pedido_id);if(o)o.estado='pendiente'}Object.assign(v,op.data)}
  }
  orders=[...om.values()].filter(o=>o.estado==='pendiente'&&Array.isArray(o.items)).map(o=>({id:o.id,cust:o.cliente||'',date:o.fecha||'',time:o.hora||'',place:o.lugar||'',note:o.nota||'',paid:!!o.pagado,items:o.items,total:o.total||0}))
    .sort((a,b)=>(a.date||'9')<(b.date||'9')?-1:(a.date||'9')>(b.date||'9')?1:(a.time||'99')<(b.time||'99')?-1:1);
  P=new Map();
  for(const p of pm.values()){
    const sizes=[...(p.tallas||[])].sort(bySize),have={},res={};let total=0,apart=0;
    for(const s of sizes)have[s]=st[p.id]?.[s]||0;
    for(const o of orders)for(const i of o.items)if(i.p===p.id)res[i.s]=(res[i.s]||0)+i.q;
    for(const s of sizes){total+=Math.max(0,have[s]);apart+=res[s]||0}
    P.set(p.id,{id:p.id,code:p.codigo,name:p.nombre||'',price:p.precio||0,cat:p.categoria,kit:p.kit||'',photo:p.foto||'',gone:p.activo===false,at:Date.parse(p.creado)||0,sizes,have,res,total,apart});
  }
  prods=[...P.values()].filter(p=>!p.gone).sort((a,b)=>b.at-a.at);
  sales=[...vm.values()].filter(v=>Array.isArray(v.items)).map(v=>({sid:v.id,t:Date.parse(v.momento)||0,date:v.fecha,items:v.items,total:v.total,pay:v.pago,ord:v.pedido_id||null,cust:v.cliente||'',void:!!v.anulada})).sort((a,b)=>b.t-a.t);
}
const own=(pid,s)=>{let n=0;if(C?.id){const o=orders.find(o=>o.id===C.id);for(const i of o?.items||[])if(i.p===pid&&i.s===s)n+=i.q}return n};
const inC=(pid,s)=>(C?.items||[]).reduce((n,i)=>n+(i.p===pid&&i.s===s?i.q:0),0);
const free=(p,s)=>(p.have[s]||0)-(p.res[s]||0)+own(p.id,s)-inC(p.id,s);

addEventListener('online',()=>{sync();pump();bump()});addEventListener('offline',()=>sync());
function sync(){
  const n=Q.length,off=navigator.onLine===false,el=$('#sync');let m='';
  if(n&&(tries||off))m=`Sin señal. ${pl(n,'cambio quedó','cambios quedaron')} en este teléfono y se ${n===1?'sube solo':'suben solos'} cuando vuelva.`;
  else if(off)m='Sin señal. Puedes seguir vendiendo: los cambios se suben cuando vuelva.';
  else if(slow)m='La conexión está lenta. Lo que ves puede estar desactualizado.';
  else if(failLoad&&srv)m='No pude actualizar. Lo que ves puede estar desactualizado.';
  el.textContent=m;el.hidden=!m;
}
let raf=0;const sched=()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;build();render();if(/^(prod|deliver|sale)$/.test(sheet)&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName))draw()})};

/* ---------- acciones sobre datos ---------- */
function record(items,total,pay,ord){
  const now=new Date(),row={id:uuid(),momento:now.toISOString(),fecha:ymd(now),items,total,pago:pay,pedido_id:ord?.id||null,cliente:ord?.cust||''};
  push([{k:'vi',row}]);LS.set('pay',pay);
  return{sid:row.id,t:now.getTime(),date:row.fecha,items,total,pay,ord:row.pedido_id,cust:row.cliente};
}
const anular=s=>push([{k:'vu',id:s.sid,data:{anulada:true}}]);
const lista=it=>it.map(i=>`${i.c} talla ${i.s}${i.q>1?' ×'+i.q:''}`).join(', ');
const sum=it=>it.reduce((n,i)=>n+i.q*i.v,0),tot=c=>c.total??sum(c.items),qty=it=>it.reduce((n,i)=>n+i.q,0);

/* ---------- borrador: venta de varios productos o pedido ---------- */
let C=LS.get('cart',null);
const keep=()=>{LS.set('cart',C);bar()};
const newC=(kind,o)=>({kind,items:[],total:null,pay:LS.get('pay','Efectivo'),cust:'',date:plus(1),time:'',place:'',note:'',paid:false,...o});
function bar(){const b=$('#cart');if(!C||(!C.items.length&&C.kind==='venta')){b.hidden=true;return}b.hidden=false;const n=qty(C.items);b.innerHTML=`<span><b>${C.kind==='venta'?'Venta':'Pedido'+(C.cust?' de '+esc(C.cust):'')}</b>${n?pl(n,'producto','productos')+', '+clp(tot(C)):'Elige un producto y su talla'}</span><i>${C.kind==='venta'?'Cobrar':'Continuar'}</i>`}

/* ---------- 3. pantallas ---------- */
let tab='stock',fs='',fc='todo',per='hoy',kbt=false;
const src={};const pic=(p,c='')=>`<span class="ph ${c}">${p?.photo?`<img src="${esc(fotoUrl(p.photo))}" alt="" loading="lazy" decoding="async">`:HANG}</span>`;
document.addEventListener('error',e=>{if(e.target.tagName==='IMG'&&e.target.parentNode?.classList.contains('ph'))e.target.parentNode.innerHTML=HANG},true);
const tile=(p,s,x={})=>{const n=Math.max(0,free(p,s)),r=p.res[s]||0;return`<button class="t ${n?n===1?'u':'':'z'} ${x.sel?'sel':''} ${x.hit?'hit':''}" data-a="${x.a||'size'}" data-p="${p.id}" data-s="${esc(s)}" ${x.a?`aria-pressed="${!!x.sel}"`:''} aria-label="${esc(p.code)} talla ${esc(s)}, ${pl(n,'disponible','disponibles')}${r?', '+pl(r,'apartada','apartadas'):''}"><b>${esc(s)}</b><i>${x.a?(n?pl(n,'queda','quedan'):r?'apartada':'no hay'):n}</i>${r?`<em>${r}</em>`:''}</button>`};
const cols=n=>n===7?7:n<=4&&n>0?Math.max(n,4):6;
function keyed(box,rows){
  const old=box._m||new Map(),m=new Map();let prev=null;
  for(const[k,h]of rows){let e=old.get(k);if(!e||e._h!==h){const t=document.createElement('template');t.innerHTML=h;const n=t.content.firstElementChild;n._h=h;if(e)e.replaceWith(n);e=n}
    const at=prev?prev.nextSibling:box.firstChild;if(at!==e)box.insertBefore(e,at);prev=e;m.set(k,e);old.delete(k)}
  for(const e of old.values())e.remove();box._m=m;
}
let shown='';
function skel(k,h){if(shown!==k){$('#main').innerHTML=`<div class="in">${h}</div>`;shown=k}}
function found(){
  const q=$('#q').value.trim(),f=flat(q),w=norm(q).split(/\s+/).filter(Boolean);
  let l=prods;
  if(f)l=l.filter(p=>flat(p.code).includes(f)||(/[a-z]/.test(f)&&w.every(x=>norm(p.code+' '+p.name).includes(x))));
  if(f)l=[...l].sort((a,b)=>(flat(b.code).endsWith(f)?1:0)-(flat(a.code).endsWith(f)?1:0));
  if(fc==='ropa'||fc==='calzado')l=l.filter(p=>p.cat===fc);
  const left=p=>p.total-p.apart;
  if(fc==='pocas')l=l.filter(p=>left(p)>0&&left(p)<=3);if(fc==='cero')l=l.filter(p=>left(p)<=0);
  if(fs)l=l.filter(p=>free(p,fs)>0);
  return l;
}
function render(){
  if($('#app').hidden)return;
  for(const b of document.querySelectorAll('nav button'))b.toggleAttribute('aria-current',b.dataset.t===tab);
  const np=$('#np');np.hidden=!orders.length;np.textContent=orders.length;
  $('#ttl').textContent={stock:'Stock',pedidos:'Pedidos',ventas:'Ventas'}[tab];
  $('#find').hidden=$('#filt').hidden=tab!=='stock'||!prods.length;
  $('#add').hidden=tab==='ventas'||(tab==='stock'&&!prods.length);$('#addt').textContent=tab==='pedidos'?'Pedido':'Agregar';
  $('#clr').hidden=!$('#q').value;
  bar();({stock:vStock,pedidos:vPed,ventas:vVen})[tab]();
}
function wait(what){
  if(srv||Q.length)return false;
  skel('w'+slow+failLoad,`<p class="mut" style="padding:24px 0">${failLoad?'No pude cargar '+what+'. Revisa la señal: lo intento de nuevo solo.':slow?'Sigo tratando de cargar '+what+'. Revisa la señal del teléfono.':'Cargando '+what+'…'}</p>`);$('#sub').textContent='';return true}
function vStock(){
  if(wait('tu stock'))return;
  const u=prods.reduce((n,p)=>n+p.total,0);
  $('#sub').textContent=prods.length?`${pl(u,'prenda','prendas')} en ${pl(prods.length,'modelo','modelos')}`:'';
  if(!prods.length){skel('s0',`<div class="emp">${JEANS}<h2>Agrega tu primer producto</h2><p class="mut">Sácale una foto, escribe el código y marca cuántas tienes de cada talla.</p><button class="btn pri" data-a="add">Sacar foto y agregar</button></div>`);return}
  const sz=[...new Set(prods.flatMap(p=>p.sizes))].sort(bySize);if(fs&&!sz.includes(fs))fs='';
  const fh=`<select id="fc" aria-label="Filtrar productos">${[['todo','Todo'],['ropa','Ropa'],['calzado','Calzado'],['pocas','Quedan pocas'],['cero','Agotados']].map(([v,t])=>`<option value="${v}" ${v===fc?'selected':''}>${t}</option>`).join('')}</select>${sz.map(s=>`<button class="chip num" data-a="fs" data-s="${esc(s)}" aria-pressed="${s===fs}" aria-label="Ver solo talla ${esc(s)}">${esc(s)}</button>`).join('')}`;
  const ff=$('#filt');if(ff._h!==fh&&document.activeElement?.id!=='fc'){ff.innerHTML=fh;ff._h=fh}
  skel('s1','<p class="hint" id="hint"></p><div class="grid" id="list"></div><div id="none"></div>');
  const l=found();
  $('#hint').innerHTML=fs?`${pl(l.length,'modelo','modelos')} con talla ${esc(fs)} disponible.`:'Toca la talla para vender. El número <em>azul</em> está apartado en pedidos.';
  keyed($('#list'),l.map(p=>[p.id,`<div class="pr"><button class="ph" data-a="open" data-p="${p.id}" aria-label="Abrir ${esc(p.code)}" style="width:84px;height:112px">${p.photo?`<img src="${esc(fotoUrl(p.photo))}" alt="" loading="lazy" decoding="async">`:HANG}</button><div><button class="hd1" data-a="open" data-p="${p.id}"><b>${esc(p.code)}</b><span>${p.price?clp(p.price):''}</span></button><p class="nm">${esc(p.name)}</p><div class="ts" style="--n:${cols(p.sizes.length)}">${p.sizes.map(s=>tile(p,s,{hit:s===fs})).join('')}</div></div></div>`]));
  const q=$('#q').value.trim();
  $('#none').innerHTML=l.length?'':`<div class="emp"><h2>${q?'No encuentro “'+esc(q)+'”':'Nada por aquí'}</h2><p class="mut">${q?'Revisa el código o agrégalo como producto nuevo.':'Ningún producto calza con este filtro.'}</p>${q?`<button class="btn pri" data-a="add" data-c="${esc(q)}">Agregar ${esc(q)}</button>`:''}<button class="btn" data-a="allf">Ver todo el stock</button></div>`;
}
const item=(i,r='')=>{const p=P.get(i.p);return`<div class="it">${pic(p)}<span><b>${esc(i.c)}</b><span class="sm">Talla <strong>${esc(i.s)}</strong>${i.q>1?' × '+i.q:''}</span></span>${r}</div>`};
function vPed(){
  if(wait('tus pedidos'))return;
  const hoy=plus(0),man=plus(1),nh=orders.filter(o=>o.date===hoy).length,nm=orders.filter(o=>o.date===man).length;
  $('#sub').textContent=orders.length?[nh&&nh+' hoy',nm&&nm+' mañana'].filter(Boolean).join(', ')||pl(orders.length,'pendiente','pendientes'):'';
  if(!orders.length){skel('p0',`<div class="emp"><h2>No hay pedidos pendientes</h2><p class="mut">Anota aquí lo que vendes por internet. Las tallas quedan apartadas y se descuentan cuando marcas la entrega.</p><button class="btn pri" data-a="add">Crear pedido</button></div>`);return}
  skel('p1','<div id="peds"></div>');
  const g=new Map();for(const o of orders){const k=o.date&&o.date<hoy?'late':o.date||'';if(!g.has(k))g.set(k,[]);g.get(k).push(o)}
  keyed($('#peds'),[...g].map(([k,l])=>[k,`<section><h2 class="dh ${k==='late'?'late':''}">${k==='late'?'Atrasados':dia(k)}<small>${pl(l.length,'pedido','pedidos')}, ${pl(l.reduce((n,o)=>n+qty(o.items),0),'prenda','prendas')}</small></h2><div class="ods">${l.map(o=>`<article class="od"><div class="top"><div><h3>${esc(o.cust||'Sin nombre')}</h3><p class="sm mut">${[k==='late'&&dia(o.date),o.time&&o.time+' h',o.place].filter(Boolean).map(esc).join(', ')||'Sin hora ni lugar'}</p></div><div style="text-align:right;flex:none"><b class="num" style="font-size:22px;line-height:1.1">${clp(o.total)}</b><p class="sm" style="color:var(${o.paid?'--mut':'--warn'})">${o.paid?'Ya pagó':'Por cobrar'}</p></div></div><div class="th">${o.items.map(i=>item(i)).join('')}</div>${o.note?`<p class="sm">${esc(o.note)}</p>`:''}<div class="two" style="grid-template-columns:1fr 1.600fr"><button class="btn" data-a="oedit" data-o="${o.id}">Editar</button><button class="btn" style="background:var(--pink);color:#fff" data-a="odel" data-o="${o.id}">Marcar entregado</button></div></article>`).join('')}</div></section>`]));
}
function rango(){const h=plus(0);if(per==='hoy')return[h,h];if(per==='7')return[plus(-6),h];const n=new Date();return per==='mes'?[ymd(new Date(n.getFullYear(),n.getMonth(),1)),h]:[ymd(new Date(n.getFullYear(),n.getMonth()-1,1)),ymd(new Date(n.getFullYear(),n.getMonth(),0))]}
function vVen(){
  if(wait('tus ventas'))return;
  $('#sub').textContent='';
  const[a,b]=rango(),l=sales.filter(s=>s.date>=a&&s.date<=b),v=l.filter(s=>!s.void),T=v.reduce((n,s)=>n+s.total,0),u=v.reduce((n,s)=>n+qty(s.items),0),pd=v.filter(s=>s.ord);
  skel('v','<div class="seg" id="vp"></div><div id="vt" style="padding-top:18px"></div><div id="vl"></div><div id="vx" style="padding-top:26px;display:grid;gap:10px"></div>');
  $('#vp').innerHTML=[['hoy','Hoy'],['7','7 días'],['mes','Este mes'],['ant','Mes pasado']].map(([k,t])=>`<button data-a="per" data-k="${k}" aria-pressed="${k===per}">${t}</button>`).join('');
  const m=PAYS.map(p=>[p,v.filter(s=>s.pay===p).reduce((n,s)=>n+s.total,0)]),mx=Math.max(1,...m.map(x=>x[1]));
  $('#vt').innerHTML=`<p class="big">${clp(T)}</p><p class="mut">${v.length?`${pl(v.length,'venta','ventas')}, ${pl(u,'prenda','prendas')}${pd.length?`. ${pl(pd.length,'fue pedido','fueron pedidos')} de internet`:''}`:per==='hoy'?'Todavía no hay ventas hoy.':'No hay ventas en este período.'}</p>${T?`<div class="pay">${m.filter(x=>x[1]).map(([p,n])=>`<div><span>${p}</span><u style="width:${n/mx*100}%"></u><span>${clp(n)}</span></div>`).join('')}</div>`:''}`;
  const g=new Map();for(const s of l){if(!g.has(s.date))g.set(s.date,[]);g.get(s.date).push(s)}
  keyed($('#vl'),[...g].map(([d,x])=>[d,`<section><h2 class="dh">${dia(d)}<small>${clp(x.reduce((n,s)=>n+(s.void?0:s.total),0))}</small></h2>${x.map(s=>`<button class="li" data-a="sale" data-s="${esc(s.sid)}" style="${s.void?'opacity:.6':''}">${pic(P.get(s.items[0].p))}<span><b>${esc(lista(s.items))}</b><span class="sm mut">${hhmm(s.t)}, ${s.void?'anulada':esc(s.pay)}${s.ord?', pedido'+(s.cust?' de '+esc(s.cust):''):''}</span></span><span class="amt" style="${s.void?'text-decoration:line-through':''}">${clp(s.total)}</span></button>`).join('')}</section>`]));
  const xh=`<div class="two"><button class="btn" data-a="csv" data-k="v">Descargar ventas</button><button class="btn" data-a="csv" data-k="s">Descargar stock</button></div><p class="sm mut">Se abren en Excel. Úsalo como respaldo cada cierto tiempo.</p><div class="out"><span class="sm mut">${esc(me?.email||'')}</span><button class="btn" data-a="salir">Cerrar sesión</button></div>${outAsk?`<div class="box w"><span>${Q.length?`Hay ${pl(Q.length,'cambio','cambios')} sin subir. Si cierras sesión ahora, se pierden.`:'¿Cerrar sesión en este teléfono?'}</span><div class="two"><button class="btn" data-a="nosalir">No, seguir</button><button class="btn" data-a="sisalir">Sí, cerrar</button></div></div>`:''}`;
  const vx=$('#vx');if(vx._h!==xh){vx.innerHTML=xh;vx._h=xh}
}
let outAsk=false;

/* ---------- 4. hojas ---------- */
let sheet=null,F={};const dlg=$('#dlg');
const head=t=>`<div class="sh1"><h2 id="sht">${t}</h2><button class="x" data-a="close" aria-label="Cerrar">${X}</button></div>`;
const seg=(k,o,v)=>`<div class="seg">${o.map(([a,t])=>`<button data-a="set" data-k="${k}" data-v="${esc(a)}" aria-pressed="${String(a)===String(v)}">${t}</button>`).join('')}</div>`;
const money=(k,v,l,id)=>`<input class="num ${l?'':'inp'}" id="${id||'f-'+k}" data-m="${k}" inputmode="numeric" autocomplete="off" placeholder="$0" value="${v?clp(v):''}" ${l?'':'aria-label="Total"'}>`;
function open(n,f){sheet=n;F=f||{};$('#sh').innerHTML='';draw();if(!dlg.open)dlg.showModal();document.activeElement?.blur?.();if(matchMedia('(hover:hover)').matches)$('.x',dlg)?.focus()}
function draw(){
  const y=$('.bd',dlg)?.scrollTop||0,a=document.activeElement,k=a?.closest?.('dialog')&&a.tagName==='BUTTON'?[...$('#sh').querySelectorAll('button')].indexOf(a):-1;
  const h=SH[sheet]?.();if(!h){close();return}$('#sh').innerHTML=h;const b=$('.bd',dlg);if(b)b.scrollTop=y;if(k>=0)$('#sh').querySelectorAll('button')[k]?.focus({preventScroll:true})}
function close(){
  if(sheet==='order'&&C){const o=C.id&&orders.find(o=>o.id===C.id);if((!C.items.length&&!C.cust)||(o&&same(o)))C=null;keep()}
  if(F.prev)URL.revokeObjectURL(F.prev);
  sheet=null;F={};if(dlg.open)dlg.close();render()}
const same=o=>JSON.stringify([o.items,o.total,o.cust,o.date,o.time,o.place,o.note,!!o.paid])===JSON.stringify([C.items,tot(C),C.cust,C.date,C.time,C.place,C.note,!!C.paid]);
dlg.addEventListener('cancel',e=>{e.preventDefault();close()});
dlg.addEventListener('click',e=>{if(e.target===dlg)close()});

const lines=()=>C.items.map((i,n)=>`<div class="li">${pic(P.get(i.p))}<span><b>${esc(i.c)} talla ${esc(i.s)}${i.q>1?' ×'+i.q:''}</b><span class="sm mut">${clp(i.v*i.q)}</span></span><button class="x" data-a="rm" data-n="${n}" aria-label="Quitar ${esc(i.c)}">${X}</button></div>`).join('');
const totf=()=>`<label class="tot"><span class="lb">Total${C.items.length>1?' <small class="mut" style="font-weight:400">(cámbialo si es promo)</small>':''}</span>${money('total',tot(C))}</label>`;
const SH={
  prod(){
    const p=P.get(F.p);if(!p)return'';const s=F.s,n=s?free(p,s):0,ap=orders.flatMap(o=>o.items.filter(i=>i.p===p.id&&(!s||i.s===s)&&o.id!==C?.id).map(i=>`${esc(i.s)} para ${esc(o.cust||'un pedido')}, ${dia(o.date).toLowerCase()}`));
    if(F.q>n&&n>0)F.q=n;
    const on=s&&n>0,k=C?.kind,act=C&&(C.items.length||k==='pedido'),t=F.q*F.v;
    return head(esc(p.code))+`<div class="bd"><div class="ph1">${pic(p)}<div style="display:grid;gap:8px;justify-items:start"><p>${esc(p.name||'Sin nombre')}</p><p class="num" style="font-size:24px;line-height:1">${p.price?clp(p.price):'Sin precio'}</p><p class="sm mut">${pl(p.total,'prenda','prendas')}${p.apart?`, ${pl(p.apart,'apartada','apartadas')}`:''}</p><button class="btn" data-a="edit" data-p="${p.id}" style="min-height:44px">Editar o sumar stock</button></div></div>
    <div class="ts" style="--n:${p.sizes.length<=4?Math.max(3,p.sizes.length):p.sizes.length===7||p.sizes.length===8?4:3}">${p.sizes.map(x=>tile(p,x,{a:'pick',sel:x===s})).join('')}</div>
    ${ap.length?`<div class="box b">${ap.length===1?'Apartada: ':'Apartadas: '}${ap.join('; ')}</div>`:''}
    ${s&&n<=0?`<div class="box w"><span>No queda talla ${esc(s)} disponible.</span><button class="btn" data-a="one">La tengo en la mano: sumar 1</button></div>`:''}
    ${on?`<div class="two"><div class="fld"><span>Cantidad</span><div class="stp"><button data-a="q" data-d="-1" aria-label="Menos" ${F.q<2?'disabled style="opacity:.3"':''}>−</button><output>${F.q}</output><button data-a="q" data-d="1" aria-label="Más" ${F.q>=n?'disabled style="opacity:.3"':''}>+</button></div></div><label class="fld"><span>Precio c/u</span>${money('v',F.v,1)}</label></div>${act?'':`<div class="fld"><span>Pago</span>${seg('pay',PAYS.map(x=>[x,x]),F.pay)}</div>`}`:''}</div>
    <div class="ft">${!s||n<=0?`<button class="btn pri" disabled>${s?'Elige otra talla':'Elige una talla'}</button>`:act?`<button class="btn pri" data-a="toC" data-go="1">${k==='venta'?'Agregar y cobrar':'Agregar al pedido'}</button><button class="btn" data-a="toC">Agregar y elegir otro</button>`:`<button class="btn pri" data-a="sell">Vender<span data-live="t">${t?clp(t):''}</span></button><div class="two"><button class="btn" data-a="resv">Dejar apartado</button><button class="btn" data-a="toC">Sumar producto</button></div>`}</div>`},
  edit(){
    const ks=Object.keys(F.cnt).sort(bySize),n=ks.reduce((a,s)=>a+F.cnt[s],0),p=F.id&&P.get(F.id),im=F.prev||(F.photo&&fotoUrl(F.photo));
    return head(F.id?'Editar '+esc(p?.code||''):'Nuevo producto')+`<div class="bd"><label class="shot ${im?'has':''}">${im?`<img src="${esc(im)}" alt="Foto del producto"><span>Cambiar foto</span>`:CAM+'Sacar o elegir foto'}<input type="file" id="f-foto" accept="image/*" aria-label="Foto del producto"></label>
    <div class="two"><label class="fld"><span>Código</span><input class="num" id="f-code" data-f="code" value="${esc(F.code)}" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" maxlength="40" placeholder="${F.id?'':esc(auto())}"></label><label class="fld"><span>Precio</span>${money('price',F.price,1)}</label></div>
    ${F.id?'':'<p class="sm mut" style="margin-top:-10px">Si no tiene código, déjalo vacío y le pongo uno.</p>'}
    ${F.dup?`<div class="box w"><span>Ya tienes un producto con el código ${esc(F.code)}.</span><button class="btn" data-a="edit" data-p="${F.dup}">Abrir ese producto</button></div>`:''}
    <label class="fld"><span>Nombre <small>(opcional)</small></span><input id="f-name" data-f="name" value="${esc(F.name)}" autocomplete="off" maxlength="120" placeholder="Jeans flare negro"></label>
    <div class="fld"><span>Tallas</span>${seg('kit',Object.entries(KITS).map(([k,v])=>[k,v.t]),F.kit)}</div>
    <div class="fld"><span>¿Cuántas tienes de cada una? <small id="f-tot">${pl(n,'prenda','prendas')} en total</small></span><div class="cn">${ks.map(s=>`<div class="${F.cnt[s]?'on':''}"><b>${esc(s)}</b><div class="stp"><button data-a="cn" data-s="${esc(s)}" data-d="-1" aria-label="Menos talla ${esc(s)}">−</button><input inputmode="numeric" id="c-${esc(s)}" data-c="${esc(s)}" value="${F.cnt[s]}" aria-label="Cantidad talla ${esc(s)}"><button data-a="cn" data-s="${esc(s)}" data-d="1" aria-label="Más talla ${esc(s)}">+</button></div></div>`).join('')}</div></div>
    ${p?.apart?`<div class="box b">${pl(p.apart,'prenda está apartada','prendas están apartadas')} en pedidos y ya ${p.apart===1?'va incluida':'van incluidas'} en estas cantidades.</div>`:''}
    <div style="display:flex;gap:8px"><input class="inp" id="f-otra" data-f="otra" value="${esc(F.otra||'')}" placeholder="Otra talla" aria-label="Otra talla" autocapitalize="characters" autocomplete="off" maxlength="8" style="flex:1"><button class="btn" data-a="otra">Agregar talla</button></div>
    ${F.id?F.ask?`<div class="box w"><span>${p?.apart?`${esc(p.code)} tiene tallas apartadas en pedidos. Entrega o cancela esos pedidos primero.`:`¿Quitar ${esc(p?.code)} del stock? Sus ventas quedan guardadas.`}</span><div class="two"><button class="btn" data-a="set" data-k="ask" data-v="">No, dejarlo</button>${p?.apart?'':'<button class="btn" data-a="gone">Sí, quitar</button>'}</div></div>`:'<button class="btn" data-a="set" data-k="ask" data-v="1" style="background:none;color:var(--mut)">Quitar este producto</button>':''}
    </div><div class="ft">${F.err?`<p class="sm" role="alert" style="color:var(--warn);font-weight:500">${esc(F.err)}</p>`:''}<button class="btn pri" data-a="save" ${F.up?'disabled':''}>${F.up?'Subiendo foto…':'Guardar'}</button>${F.nof?'<button class="btn" data-a="save" data-nof="1">Guardar sin la foto</button>':''}</div>`},
  cart(){if(!C?.items.length)return'';
    return head('Cobrar venta')+`<div class="bd"><div>${lines()}</div>${totf()}<div class="fld"><span>Pago</span>${seg('C.pay',PAYS.map(x=>[x,x]),C.pay)}</div><div class="two"><button class="btn" data-a="more">Sumar producto</button><button class="btn" data-a="toOrd">Dejar como pedido</button></div><button class="btn" data-a="drop" style="background:none;color:var(--mut)">Descartar esta venta</button></div><div class="ft"><button class="btn pri" data-a="pay">Registrar venta<span data-live="c">${clp(tot(C))}</span></button></div>`},
  order(){if(!C)return'';const d=C.date,h=plus(0),m=plus(1);
    return head(C.id?'Editar pedido':'Nuevo pedido')+`<div class="bd"><div>${lines()}<button class="btn" data-a="more" style="width:100%;margin-top:${C.items.length?12:0}px">${C.items.length?'Sumar otro producto':'Elegir producto y talla'}</button></div>
    <label class="fld"><span>Cliente</span><input id="o-cust" data-o="cust" value="${esc(C.cust)}" autocomplete="off" autocapitalize="words" maxlength="120" placeholder="Nombre o Instagram"></label>
    <div class="fld"><span>Entrega</span><div class="seg"><button data-a="date" data-v="${h}" aria-pressed="${d===h}">Hoy</button><button data-a="date" data-v="${m}" aria-pressed="${d===m}">Mañana</button></div></div>
    <div class="two"><label class="fld"><span>Día</span><input type="date" id="o-date" data-o="date" value="${esc(d)}"></label><label class="fld"><span>Hora <small>(opcional)</small></span><input type="time" id="o-time" data-o="time" value="${esc(C.time)}"></label></div>
    <label class="fld"><span>Lugar <small>(opcional)</small></span><input id="o-place" data-o="place" value="${esc(C.place)}" autocomplete="off" maxlength="200" placeholder="Metro, dirección o feria"></label>
    <label class="fld"><span>Nota <small>(opcional)</small></span><textarea id="o-note" data-o="note" maxlength="1000" placeholder="Teléfono, color, detalle">${esc(C.note)}</textarea></label>
    ${C.items.length?totf():''}<div class="fld"><span>Pago</span>${seg('C.paid',[['','Paga al recibir'],['1','Ya pagó']],C.paid?'1':'')}</div>
    ${C.id?F.ask?`<div class="box w"><span>¿Cancelar este pedido? Las tallas vuelven a quedar disponibles.</span><div class="two"><button class="btn" data-a="set" data-k="ask" data-v="">No, dejarlo</button><button class="btn" data-a="ocan">Sí, cancelar</button></div></div>`:'<button class="btn" data-a="set" data-k="ask" data-v="1" style="background:none;color:var(--mut)">Cancelar pedido</button>':'<button class="btn" data-a="drop" style="background:none;color:var(--mut)">Descartar</button>'}
    </div><div class="ft"><button class="btn pri" data-a="osave" ${C.items.length?'':'disabled'}>${C.items.length?C.id?'Guardar cambios':'Guardar y apartar tallas':'Falta elegir un producto'}</button></div>`},
  deliver(){const o=orders.find(o=>o.id===F.o);if(!o)return'';
    return head('Entregar a '+esc(o.cust||'cliente'))+`<div class="bd"><div class="th">${o.items.map(i=>item(i)).join('')}</div><label class="tot"><span class="lb">${o.paid?'Total pagado':'Total a cobrar'}</span>${money('dt',F.dt)}</label><div class="fld"><span>${o.paid?'Pagó con':'Pago'}</span>${seg('pay',PAYS.map(x=>[x,x]),F.pay)}</div><p class="sm mut">Se descuenta del stock y queda en Ventas.</p></div><div class="ft"><button class="btn pri" data-a="dok">Confirmar entrega</button></div>`},
  sale(){const s=sales.find(s=>s.sid===F.sid);if(!s)return'';
    return head(s.void?'Venta anulada':s.ord?'Pedido entregado':'Venta')+`<div class="bd"><p class="mut">${dia(s.date)}, ${hhmm(s.t)}${s.cust?', '+esc(s.cust):''}</p><div class="th">${s.items.map(i=>item(i)).join('')}</div>${s.void?`<p class="num" style="font-size:24px">${clp(s.total)}</p>`:`<label class="tot"><span class="lb">Total</span>${money('st',F.st)}</label><div class="fld"><span>Pago</span>${seg('pay',PAYS.map(x=>[x,x]),F.pay)}</div>${F.ask?`<div class="box w"><span>¿Anular esta venta? ${s.ord?'El pedido vuelve a Pedidos y sus tallas quedan apartadas.':'Las prendas vuelven al stock.'}</span><div class="two"><button class="btn" data-a="set" data-k="ask" data-v="">No, dejarla</button><button class="btn" data-a="void">Sí, anular</button></div></div>`:'<button class="btn" data-a="set" data-k="ask" data-v="1">Anular venta</button>'}`}</div>${s.void?'':'<div class="ft"><button class="btn pri" data-a="sup">Guardar cambios</button></div>'}`}
};
const auto=()=>{const u=new Set(prods.map(p=>flat(p.code)));let n=101;while(u.has(String(n)))n++;return String(n)};
const newE=(code='',kit)=>{kit??=LS.get('kit','jeans');if(!KITS[kit])kit='jeans';return{code,name:'',price:0,kit,cnt:Object.fromEntries(KITS[kit].s.map(s=>[s,0])),base:{},photo:''}};
const editF=p=>({id:p.id,code:p.code,name:p.name,price:p.price,kit:p.kit,cnt:Object.fromEntries(p.sizes.map(s=>[s,Math.max(0,p.have[s])])),base:Object.fromEntries(p.sizes.map(s=>[s,p.have[s]])),photo:p.photo});
const openP=(id,s)=>{const p=P.get(id);if(p)open('prod',{p:id,s:s??(p.sizes.length===1?p.sizes[0]:null),q:1,v:p.price||0,pay:LS.get('pay','Efectivo')})};

async function shrink(file){
  const u=URL.createObjectURL(file),im=new Image();im.src=u;
  try{await im.decode()}catch{await new Promise((y,n)=>{if(im.complete&&im.naturalWidth)y();im.onload=y;im.onerror=n})}
  const k=Math.min(1,960/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.naturalWidth*k));c.height=Math.max(1,Math.round(im.naturalHeight*k));
  c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);
  return new Promise((y,n)=>c.toBlob(b=>b?y(b):n(),'image/jpeg',.8));
}
async function save(nof){
  const f=F;f.err='';f.dup='';f.code=f.code.trim().toUpperCase();
  const d=f.code&&prods.find(p=>p.id!==f.id&&flat(p.code)===flat(f.code));
  if(d){f.dup=d.id;draw();$('.bd',dlg).scrollTop=180;return}
  if(f.id&&!f.code){f.err='Escribe el código.';draw();return}
  if(!f.id&&!Object.values(f.cnt).some(Boolean)){f.err='Marca cuántas tienes en al menos una talla.';draw();return}
  let photo=f.photo||null,del='';
  if(f.blob&&!nof){
    f.up=true;f.nof=false;draw();
    try{const path=uuid()+'.jpg',r=await sb.storage.from('fotos').upload(path,f.blob,{contentType:'image/jpeg',cacheControl:'31536000',upsert:false});if(r.error)throw r.error;src[path]=URL.createObjectURL(f.blob);del=f.photo;photo=path}
    catch(e){f.up=false;if(F!==f)return;f.err=navigator.onLine===false?'Sin señal no se puede subir la foto. Guárdalo sin foto y agrégala después.':'No se pudo subir la foto. Revisa la señal y prueba otra vez.';f.nof=true;draw();return}
    f.up=false;if(F!==f)return toast('Cerraste antes de guardar. El producto no quedó guardado.');
  }
  const cat=KITS[f.kit]?.cat||P.get(f.id)?.cat||'ropa',tallas=Object.keys(f.cnt).sort(bySize),ops=[];let code=f.code;
  const pid=f.id||uuid();
  if(!f.id){code=code||auto();ops.push({k:'pi',row:{id:pid,codigo:code,nombre:f.name.trim(),precio:f.price,categoria:cat,kit:f.kit,tallas,foto:photo,activo:true}})}
  for(const s of tallas){const dl=f.cnt[s]-(f.base[s]||0);if(dl)ops.push({k:'aj',row:{id:uuid(),producto_id:pid,talla:s,delta:dl}})}
  for(const s in f.base)if(!(s in f.cnt)&&f.base[s])ops.push({k:'aj',row:{id:uuid(),producto_id:pid,talla:s,delta:-f.base[s]}});
  if(f.id)ops.push({k:'pu',id:pid,data:{codigo:code,nombre:f.name.trim(),precio:f.price,categoria:cat,kit:f.kit,tallas,foto:photo},...(del&&{del})});
  push(ops);if(!f.id)LS.set('kit',f.kit);
  if(f.id)toast(code+' actualizado');else toast(code+' guardado','Agregar otro',()=>open('edit',newE()));
  $('#q').value='';close();
}

/* ---------- aviso ---------- */
let tt=0,tf=null;
function toast(m,b,fn){const t=$('#toast');clearTimeout(tt);t.innerHTML=`<span>${esc(m)}</span>${b?`<button data-a="tb">${esc(b)}</button>`:''}`;t.hidden=false;tf=fn;tt=setTimeout(()=>t.hidden=true,b?8000:3500)}
const sold=s=>toast(`Vendido: ${lista(s.items)}, ${clp(s.total)}`,'Deshacer',()=>{anular(s);toast('Venta anulada. Volvió al stock.')});

async function csv(k){
  const q=v=>`"${String(v??'').replace(/"/g,'""')}"`;let rows,name;
  if(k==='s'){name='stock';rows=[['Código','Producto','Tipo','Talla','Disponible','Apartado','Precio']];for(const p of prods)for(const s of p.sizes)rows.push([p.code,p.name,p.cat,s,p.have[s]-(p.res[s]||0),p.res[s]||0,p.price])}
  else{name='ventas';let lst=sales;
    try{const r=await all(()=>sb.from('ventas').select('*').order('id'));const m=new Map(sales.map(s=>[s.sid,s]));for(const v of r)if(!m.has(v.id))m.set(v.id,{sid:v.id,t:Date.parse(v.momento),date:v.fecha,items:v.items,total:v.total,pay:v.pago,ord:v.pedido_id,cust:v.cliente,void:v.anulada});lst=[...m.values()].sort((a,b)=>b.t-a.t)}
    catch{toast('Sin señal: descargo solo las ventas de los últimos dos meses.')}
    rows=[['Fecha','Hora','Código','Producto','Talla','Cantidad','Precio c/u','Total venta','Pago','Origen','Cliente','Estado']];
    for(const s of lst)s.items.forEach((i,n)=>rows.push([s.date,hhmm(s.t),i.c,i.n,i.s,i.q,i.v,n?'':s.total,s.pay,s.ord?'Pedido':'Feria',s.cust||'',s.void?'Anulada':'']))}
  const file=new File(['\ufeff'+rows.map(r=>r.map(q).join(';')).join('\r\n')],`${name} ${plus(0)}.csv`,{type:'text/csv'});
  if(navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file]});return}catch(e){if(e?.name==='AbortError')return}}
  const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=file.name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},5000);
}

/* ---------- 5. acciones ---------- */
const add=()=>{const p=P.get(F.p);C??=newC('venta');if(C.kind==='venta'&&!C.items.length)C.pay=F.pay||C.pay;
  const i=C.items.find(i=>i.p===p.id&&i.s===F.s&&i.v===F.v);if(i)i.q+=F.q;else C.items.push({p:p.id,c:p.code,n:p.name,s:F.s,q:F.q,v:F.v});C.total=null;keep()};
const goTab=t=>{tab=t;outAsk=false;$('#main').scrollTop=0;render();$('#main').scrollTop=0};
const orow=c=>({cliente:c.cust.trim(),fecha:c.date||null,hora:c.time||'',lugar:c.place.trim(),nota:c.note.trim(),pagado:!!c.paid,items:c.items,total:tot(c)});
const A={
  tab:d=>goTab(d.t),
  add:d=>{if(tab==='pedidos'){if(C?.id){toast('Termina primero el pedido que estás editando.');return open('order')}if(!C)C=newC('pedido');C.kind='pedido';keep();open('order')}else open('edit',newE(d.c||''))},
  clr:()=>{$('#q').value='';render();$('#q').focus()},
  kb:(d,b)=>{kbt=!kbt;const q=$('#q');q.blur();q.inputMode=kbt?'text':'numeric';q.placeholder=kbt?'Código o nombre':'Código del producto';b.textContent=kbt?'123':'ABC';q.focus()},
  fs:d=>{fs=fs===d.s?'':d.s;render();$('#main').scrollTop=0},allf:()=>{fs='';fc='todo';$('#q').value='';render()},
  open:d=>openP(d.p),size:d=>openP(d.p,d.s),pick:d=>{F.s=d.s;F.q=1;draw()},
  q:d=>{F.q=Math.max(1,F.q+ +d.d);draw()},
  one:()=>{push([{k:'aj',row:{id:uuid(),producto_id:F.p,talla:F.s,delta:1}}]);build();draw()},
  set:d=>{if(d.k==='kit'){const c={};for(const s of KITS[d.v].s)c[s]=F.cnt[s]||0;for(const s in F.cnt)if(F.cnt[s])c[s]=F.cnt[s];F.cnt=c;F.kit=d.v}
    else if(d.k==='C.pay'){C.pay=d.v;keep()}else if(d.k==='C.paid'){C.paid=!!d.v;keep()}else F[d.k]=d.v;draw()},
  sell:()=>{if(!F.v){$('#f-v').focus();toast('Escribe el precio cobrado.');return}const p=P.get(F.p),s=record([{p:p.id,c:p.code,n:p.name,s:F.s,q:F.q,v:F.v}],F.q*F.v,F.pay);$('#q').value='';close();sold(s)},
  resv:()=>{C=newC('pedido');add();open('order')},
  toC:d=>{add();if(d.go)open(C.kind==='venta'?'cart':'order');else{$('#q').value='';close();if(tab!=='stock')goTab('stock')}},
  cart:()=>open(C.kind==='venta'?'cart':'order'),
  more:()=>{sheet=null;F={};dlg.close();goTab('stock');keep()},
  rm:d=>{C.items.splice(+d.n,1);C.total=null;keep();if(!C.items.length&&C.kind==='venta'){C=null;keep();close()}else draw()},
  drop:()=>{C=null;keep();close()},toOrd:()=>{C.kind='pedido';keep();open('order')},
  pay:()=>{const c=C;C=null;keep();const s=record(c.items,tot(c),c.pay);$('#q').value='';close();sold(s)},
  date:d=>{C.date=d.v;keep();draw()},
  osave:()=>{const c=C;if(c.id)push([{k:'ou',id:c.id,data:orow(c)}]);else push([{k:'oi',row:{id:uuid(),...orow(c),estado:'pendiente'}}]);
    C=null;keep();close();goTab('pedidos');toast(c.id?'Pedido actualizado':`${pl(qty(c.items),'prenda apartada','prendas apartadas')} para ${c.cust.trim()||'el pedido'}`)},
  oedit:d=>{const o=orders.find(o=>o.id===d.o);if(!o)return;if(C&&C.id!==o.id&&C.items.length){toast('Termina primero lo que tienes abierto abajo.');return}C=newC('pedido',{id:o.id,items:o.items.map(i=>({...i})),total:o.total===sum(o.items)?null:o.total,cust:o.cust,date:o.date,time:o.time,place:o.place,note:o.note,paid:o.paid});keep();open('order')},
  ocan:()=>{push([{k:'ou',id:C.id,data:{estado:'cancelado'}}]);C=null;keep();close();toast('Pedido cancelado. Las tallas quedaron disponibles.')},
  odel:d=>{const o=orders.find(o=>o.id===d.o);if(o)open('deliver',{o:o.id,pay:LS.get('payo','Transferencia'),dt:o.total})},
  dok:()=>{const o=orders.find(o=>o.id===F.o);if(!o)return close();if(C?.id===o.id){C=null;keep()}LS.set('payo',F.pay);const k=LS.get('pay','Efectivo'),s=record(o.items,F.dt,F.pay,o);LS.set('pay',k);close();toast(`Entregado a ${o.cust||'cliente'}: ${clp(s.total)}`,'Deshacer',()=>{anular(s);toast('El pedido volvió a Pendientes.')})},
  per:d=>{per=d.k;render()},
  sale:d=>{const s=sales.find(s=>s.sid===d.s);if(s)open('sale',{sid:s.sid,pay:s.pay,st:s.total})},
  sup:()=>{push([{k:'vu',id:F.sid,data:{pago:F.pay,total:F.st}}]);close();toast('Venta actualizada')},
  void:()=>{const s=sales.find(s=>s.sid===F.sid);anular(s);close();toast('Venta anulada. '+(s.ord?'El pedido volvió a Pedidos.':'Volvió al stock.'))},
  edit:d=>{const p=P.get(d.p);if(p)open('edit',editF(p))},
  cn:d=>{F.cnt[d.s]=Math.max(0,F.cnt[d.s]+ +d.d);const i=$(`[data-c="${CSS.escape(d.s)}"]`,dlg);i.value=F.cnt[d.s];cnt(i)},
  otra:()=>{const s=(F.otra||'').trim().toUpperCase().replace(/\./g,',').slice(0,8);if(s&&!(s in F.cnt))F.cnt[s]=0;F.otra='';draw()},
  save:d=>save(!!d.nof),
  gone:()=>{const p=P.get(F.id);push([{k:'pu',id:p.id,data:{activo:false}}]);close();toast(p.code+' quitado del stock','Deshacer',()=>push([{k:'pu',id:p.id,data:{activo:true}}]))},
  csv:d=>csv(d.k),tb:()=>{const f=tf;$('#toast').hidden=true;f?.()},close,
  salir:()=>{outAsk=true;render()},nosalir:()=>{outAsk=false;render()},sisalir:()=>salir(),
  entrar:()=>entrar(),revisar:()=>revisar(),fuera:()=>salir()
};
const cnt=i=>{i.closest('.stp').parentNode.classList.toggle('on',F.cnt[i.dataset.c]>0);$('#f-tot').textContent=pl(Object.values(F.cnt).reduce((a,b)=>a+b,0),'prenda','prendas')+' en total'};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&!b.disabled)A[b.dataset.a]?.(b.dataset,b)});
document.addEventListener('input',e=>{
  const t=e.target,d=t.dataset;
  if(t.id==='q'){render();$('#main').scrollTop=0}
  else if(d.m){const n=int(t.value);t.value=n?clp(n):'';if(d.m==='total'){C.total=n;keep()}else F[d.m]=n;const a=$('[data-live=t]',dlg),c=$('[data-live=c]',dlg);if(a)a.textContent=F.v?clp(F.q*F.v):'';if(c)c.textContent=clp(tot(C))}
  else if(d.f)F[d.f]=t.value;
  else if(d.c){F.cnt[d.c]=Math.min(9999,int(t.value));cnt(t)}
  else if(d.o&&t.closest('dialog')){C[d.o]=t.value;keep()}
});
document.addEventListener('focusin',e=>{if(e.target.dataset?.c)e.target.select()});
document.addEventListener('change',async e=>{
  const t=e.target;
  if(t.id==='fc'){fc=t.value;t.blur();render();$('#main').scrollTop=0}
  else if(t.dataset.c)t.value=F.cnt[t.dataset.c];
  else if(t.id==='o-date'){t.blur();draw()}
  else if(t.id==='f-foto'&&t.files[0]){const f=F;try{f.blob=await shrink(t.files[0]);if(f.prev)URL.revokeObjectURL(f.prev);f.prev=URL.createObjectURL(f.blob);f.err='';f.nof=false}catch{f.err='No pude leer esa foto. Prueba con otra.'}if(F===f)draw()}
});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='q')e.target.blur();if(e.key==='Enter'&&e.target.id==='f-otra'){e.preventDefault();A.otra()}});
document.addEventListener('submit',e=>{e.preventDefault();if(e.target.id==='lf')entrar()});
$('#main').addEventListener('touchmove',()=>{if(document.activeElement?.id==='q')$('#q').blur()},{passive:true});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&me){sched();pump();bump(100)}});
setInterval(()=>{if(!document.hidden&&me)bump(0)},90000);

/* ---------- 6. inicio y sesión ---------- */
const lb=$('#lbody');
function pantalla(h){$('#app').hidden=true;$('#login').hidden=false;if(dlg.open)dlg.close();lb.innerHTML=h}
function verLogin(msg){
  if(!sb)return pantalla(`<div class="box w">Falta configurar la app: abre <b>config.js</b> y pega la URL y la clave publishable de tu proyecto de Supabase.</div>`);
  pantalla(`<form id="lf" style="display:grid;gap:16px" novalidate>${msg?`<div class="box w" role="alert">${esc(msg)}</div>`:''}
  <label class="fld"><span>Correo</span><input id="le" type="email" autocomplete="username" inputmode="email" autocapitalize="off" autocorrect="off" spellcheck="false" value="${esc(LS.get('ultimo',''))}"></label>
  <label class="fld"><span>Contraseña</span><input id="lp" type="password" autocomplete="current-password"></label>
  <button class="btn pri" id="lbtn">Entrar</button><p class="sm mut">Las cuentas las crea quien administra la tienda en Supabase.</p></form>`);
}
async function entrar(){
  const e=$('#le').value.trim().toLowerCase(),p=$('#lp').value,b=$('#lbtn');
  if(!e||!p)return verLogin('Escribe tu correo y tu contraseña.');
  b.disabled=true;b.textContent='Entrando…';LS.set('ultimo',e);
  const r=await sb.auth.signInWithPassword({email:e,password:p}).catch(x=>({error:x}));
  if(r.error){verLogin(r.error.status===400?'Correo o contraseña incorrectos.':navigator.onLine===false?'Sin señal. Conéctate para entrar la primera vez.':'No pude entrar. Prueba de nuevo en un rato.');$('#lp').focus();return}
  dentro(r.data.user);
}
async function revisar(){
  const r=await sb.rpc('es_equipo');
  if(!r.error&&r.data===false){
    pantalla(`<h2 style="font:700 27px/1.1 var(--cond)">Tu cuenta todavía no tiene acceso</h2><p>El correo <b>${esc(me.email)}</b> entró bien, pero no está en la tabla <b>equipo</b>. Quien administra la tienda debe ejecutar esto en Supabase, en SQL Editor:</p><code>insert into public.equipo (email) values ('${esc(me.email)}');</code><button class="btn pri" data-a="revisar">Ya lo agregaron, revisar</button><button class="btn" data-a="fuera">Usar otra cuenta</button>`);
    return false}
  return true;
}
async function dentro(u){
  const nuevo=me?.email!==u.email;me={email:u.email};LS.set('me',me);
  if(nuevo){srv=null;Q=[];S=[];LS.del('snap');LS.set('q',Q);C=null;keep()}
  if(!(await revisar()))return;
  $('#login').hidden=true;$('#app').hidden=false;shown='';build();render();sync();
  canal();load();pump();
}
let ch=null;
function canal(){
  if(ch)return;ch=sb.channel('cambios');
  for(const t of ['productos','ajustes','pedidos','ventas'])ch.on('postgres_changes',{event:'*',schema:'public',table:t},()=>bump());
  ch.subscribe(s=>{if(s==='SUBSCRIBED')bump()});
}
async function salir(){
  outAsk=false;me=null;srv=null;Q=[];S=[];C=null;
  try{await sb.auth.signOut({scope:'local'})}catch{}
  ch&&sb.removeChannel(ch);ch=null;
  for(const k of ['me','snap','q','cart'])LS.del(k);
  verLogin();
}
async function inicio(){
  if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'))navigator.serviceWorker.register('sw.js').catch(()=>{});
  if(!sb)return verLogin();
  sb.auth.onAuthStateChange((ev,s)=>{if(ev==='SIGNED_OUT'&&me)salir();if(ev==='TOKEN_REFRESHED'&&me){pump();bump()}});
  const r=await sb.auth.getSession().catch(()=>({data:{}}));
  const u=r.data?.session?.user;
  if(u)return dentro(u);
  // Sin señal y con sesión guardada: abrir con lo último que se vio
  if(me&&LS.get('auth',null)){$('#login').hidden=true;$('#app').hidden=false;build();render();sync();
    const t=setInterval(async()=>{const x=await sb.auth.getSession().catch(()=>null);if(x?.data?.session){clearInterval(t);dentro(x.data.session.user)}},15000);return}
  verLogin();
}
inicio();
}
