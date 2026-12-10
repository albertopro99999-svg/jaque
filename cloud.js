(() => {
  'use strict';
  const cfg = window.JAQUE_SUPABASE_CONFIG || {};
  const configured = /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(cfg.url || '') &&
    typeof cfg.anonKey === 'string' && cfg.anonKey.length > 30 && !cfg.anonKey.includes('TU_');
  const style = document.createElement('style');
  style.textContent = `
    #jaqueCloudFab{position:fixed;right:22px;bottom:22px;z-index:80;border:1px solid #6d8c58;background:#b5ef6a;color:#172218;border-radius:999px;padding:13px 18px;font-weight:800;box-shadow:0 8px 30px #0006}
    #jaqueCloudModal{display:none;position:fixed;inset:0;z-index:90;background:#050907c9;backdrop-filter:blur(8px);padding:18px;place-items:center}
    #jaqueCloudModal.open{display:grid}
    .jc-card{width:min(680px,100%);max-height:min(82vh,760px);overflow:auto;background:#19221e;border:1px solid #39483d;border-radius:20px;padding:22px;color:#edf4ee;box-shadow:0 25px 90px #0009;font:14px 'DM Sans',sans-serif}
    .jc-head{display:flex;justify-content:space-between;align-items:center;gap:12px}.jc-head h2{font:800 22px Manrope,sans-serif;margin:0}.jc-muted{color:#94a59a;font-size:12px;line-height:1.5}
    .jc-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:16px}.jc-grid input,.jc-card input{min-width:0;width:100%;padding:11px 12px;border:1px solid #39483d;border-radius:9px;background:#111a15;color:#edf4ee;outline:none}
    .jc-btn{border:1px solid #405343;border-radius:9px;padding:10px 13px;background:#26352b;color:#edf4ee;font-weight:700;cursor:pointer}.jc-btn.primary{background:#b5ef6a;color:#172218;border:0}.jc-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.jc-section{border-top:1px solid #344238;margin-top:18px;padding-top:16px}.jc-list{display:grid;gap:7px;margin-top:10px}.jc-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px;border-radius:9px;background:#111a15}.jc-row small{color:#94a59a}.jc-status{margin-top:12px;color:#b5ef6a;font-size:12px;min-height:18px}.jc-table{width:100%;border-collapse:collapse;margin-top:10px}.jc-table td{padding:9px 6px;border-bottom:1px solid #344238}.jc-table td:last-child{text-align:right;font-weight:700}
    @media(max-width:520px){#jaqueCloudFab{right:12px;bottom:12px}.jc-card{padding:16px}.jc-grid{grid-template-columns:1fr}}
  `;
  document.head.appendChild(style);
  const fab = document.createElement('button'); fab.id='jaqueCloudFab'; fab.textContent='♟ Cuenta JAQUE';
  const modal=document.createElement('div'); modal.id='jaqueCloudModal';
  modal.innerHTML=`<section class="jc-card" role="dialog" aria-modal="true" aria-labelledby="jcTitle">
    <div class="jc-head"><h2 id="jcTitle">JAQUE Cloud</h2><button class="jc-btn" id="jcClose" aria-label="Cerrar">✕</button></div>
    <p class="jc-muted" id="jcIntro">Tu perfil, clasificación y amigos sincronizados entre dispositivos.</p>
    <div id="jcAuth">
      <div class="jc-grid"><input id="jcEmail" type="email" autocomplete="email" placeholder="Correo electrónico"><input id="jcPassword" type="password" autocomplete="current-password" placeholder="Contraseña"></div>
      <div class="jc-actions"><button class="jc-btn primary" id="jcRegister">Crear cuenta</button><button class="jc-btn" id="jcLogin">Iniciar sesión</button></div>
    </div>
    <div id="jcAccount" hidden>
      <div class="jc-row"><div><strong id="jcUsername">Jugador</strong><br><small id="jcEmailLabel"></small></div><button class="jc-btn" id="jcLogout">Cerrar sesión</button></div>
      <div class="jc-section"><strong>Tu nombre público</strong><div class="jc-grid"><input id="jcName" maxlength="24" placeholder="Nombre de jugador"><button class="jc-btn primary" id="jcSave">Guardar perfil</button></div></div>
      <div class="jc-section"><strong>Clasificación global</strong><div id="jcLeaderboard" class="jc-list"><span class="jc-muted">Cargando ranking…</span></div></div>
      <div class="jc-section"><strong>Amigos</strong><div class="jc-grid"><input id="jcFriendName" maxlength="24" placeholder="Buscar por nombre de jugador"><button class="jc-btn" id="jcAddFriend">Enviar solicitud</button></div><div id="jcFriends" class="jc-list"></div></div>
    </div>
    <div class="jc-status" id="jcStatus" role="status" aria-live="polite"></div>
    <p class="jc-muted">Privacidad: tu correo no aparece en el ranking. Usa un alias, no tu nombre completo. No compartas tu contraseña.</p>
  </section>`;
  document.body.append(fab,modal);
  const $=id=>document.getElementById(id);
  let sb=null,user=null,profile=null;
  const status=s=>$('jcStatus').textContent=s;
  const safe=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const getLocal=()=>window.JaqueCompetitive?.playerData?.()||{name:'Jugador',elo:1000};
  function open(){modal.classList.add('open');if(!configured)status('Falta configurar Supabase. Sigue los pasos de CONFIGURAR-SUPABASE.md.')}
  function close(){modal.classList.remove('open')}
  fab.addEventListener('click',open);$('jcClose').addEventListener('click',close);
  modal.addEventListener('click',e=>{if(e.target===modal)close()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
  function showAccount(){ $('jcAuth').hidden=!!user; $('jcAccount').hidden=!user; $('jcIntro').textContent=user?'Cuenta conectada: tu perfil se sincroniza con JAQUE Cloud.':'Crea una cuenta o inicia sesión para sincronizar tu progreso.'; if(user){$('jcEmailLabel').textContent=user.email||'';$('jcUsername').textContent=profile?.username||'Jugador';$('jcName').value=profile?.username||getLocal().name;loadLeaderboard();loadFriends();}}
  async function ensureProfile(name){
    const local=getLocal();
    const wanted=String(name||local.name||'Jugador').trim().replace(/[^\p{L}\p{N}_ -]/gu,'').slice(0,24)||'Jugador';
    const {data:existing,error:readErr}=await sb.from('profiles').select('*').eq('id',user.id).maybeSingle();
    if(readErr)throw readErr;
    if(existing){profile=existing;return existing;}
    const {data,error}=await sb.from('profiles').insert({id:user.id,username:wanted}).select().single();
    if(error)throw error;profile=data;return data;
  }
  async function loadLeaderboard(){
    const box=$('jcLeaderboard');box.innerHTML='<span class="jc-muted">Actualizando…</span>';
    const {data,error}=await sb.from('leaderboard').select('id,username,elo,wins,draws,losses').order('elo',{ascending:false}).limit(20);
    if(error){box.textContent='No se pudo cargar el ranking.';return;}
    box.innerHTML=data.length?data.map((p,i)=>`<div class="jc-row"><span>${i+1}. <strong>${safe(p.username)}</strong><br><small>${p.wins} V · ${p.draws} T · ${p.losses} D</small></span><strong>${p.elo} Elo</strong></div>`).join(''):'Todavía no hay jugadores en el ranking.';
  }
  async function loadFriends(){
    const box=$('jcFriends');box.innerHTML='<span class="jc-muted">Cargando solicitudes…</span>';
    const {data,error}=await sb.from('friend_requests').select('id,sender,receiver,status,created_at').or('sender.eq.'+user.id+',receiver.eq.'+user.id).order('created_at',{ascending:false}).limit(30);
    if(error){box.textContent='No se pudieron cargar las solicitudes.';return;}
    const ids=[...new Set(data.map(r=>r.sender===user.id?r.receiver:r.sender))];
    let people={};
    if(ids.length){const q=await sb.from('profiles').select('id,username,elo').in('id',ids);if(!q.error)people=Object.fromEntries(q.data.map(p=>[p.id,p]));}
    box.innerHTML=data.length?data.map(r=>{const incoming=r.receiver===user.id,p=people[incoming?r.sender:r.receiver]||{username:'Jugador',elo:1000};return `<div class="jc-row"><span><strong>${safe(p.username)}</strong><br><small>${r.status==='accepted'?'Amigos':r.status==='pending'?(incoming?'Solicitud recibida':'Solicitud enviada'):'Solicitud rechazada'} · ${p.elo} Elo</small></span>${incoming&&r.status==='pending'?'<button class="jc-btn primary" data-accept="'+r.id+'">Aceptar</button>':''}</div>`;}).join(''):'Todavía no tienes solicitudes.';
    box.querySelectorAll('[data-accept]').forEach(b=>b.addEventListener('click',async()=>{const {error}=await sb.from('friend_requests').update({status:'accepted'}).eq('id',b.dataset.accept);status(error?'No se pudo aceptar.':'Solicitud aceptada.');loadFriends();}));
  }
  async function register(){
    const email=$('jcEmail').value.trim(),password=$('jcPassword').value;
    if(!email||password.length<10){status('Ingresa un correo válido y una contraseña de al menos 10 caracteres.');return;}
    const {data,error}=await sb.auth.signUp({email,password});
    if(error)throw error;
    if(data.session){user=data.user;profile=await ensureProfile(getLocal().name);showAccount();status('Cuenta creada y conectada.');}
    else status('Revisa tu correo para confirmar la cuenta y luego inicia sesión.');
  }
  async function login(){
    const {data,error}=await sb.auth.signInWithPassword({email:$('jcEmail').value.trim(),password:$('jcPassword').value});
    if(error)throw error;user=data.user;profile=await ensureProfile(getLocal().name);showAccount();status('Sesión iniciada. Tu perfil de cuenta está conectado.');
  }
  async function logout(){await sb.auth.signOut();user=null;profile=null;showAccount();status('Sesión cerrada.');}
  async function saveName(){
    const name=$('jcName').value.trim().replace(/[^\p{L}\p{N}_ -]/gu,'').slice(0,24);
    if(name.length<3){status('El nombre debe tener al menos 3 caracteres.');return;}
    const {data,error}=await sb.from('profiles').update({username:name,updated_at:new Date().toISOString()}).eq('id',user.id).select().single();
    if(error)throw error;profile=data;$('jcUsername').textContent=name;status('Nombre actualizado.');loadLeaderboard();
  }
  async function addFriend(){
    const name=$('jcFriendName').value.trim();
    if(name.length<3){status('Escribe el nombre público exacto del jugador.');return;}
    const {data:target,error:findErr}=await sb.from('profiles').select('id,username').ilike('username',name).limit(2);
    if(findErr)throw findErr;
    if(!target?.length){status('No encontramos ese jugador.');return;}
    if(target.length>1){status('Hay varios nombres parecidos; escribe el nombre exacto.');return;}
    if(target[0].id===user.id){status('No puedes enviarte una solicitud.');return;}
    const {error}=await sb.from('friend_requests').insert({sender:user.id,receiver:target[0].id});
    if(error)throw error;$('jcFriendName').value='';status('Solicitud enviada a '+target[0].username+'.');loadFriends();
  }
  function guard(fn){return async()=>{try{await fn()}catch(e){status(e.message||'Ocurrió un error. Revisa la configuración de Supabase.')}}}
  $('jcRegister').addEventListener('click',guard(register));$('jcLogin').addEventListener('click',guard(login));
  $('jcLogout').addEventListener('click',guard(logout));$('jcSave').addEventListener('click',guard(saveName));$('jcAddFriend').addEventListener('click',guard(addFriend));
  let resolveCloudReady;
  const cloudReady = new Promise(resolve => { resolveCloudReady = resolve; });
  // Expose only a narrow, token-safe bridge for the chess client.
  // Supabase JS attaches the current user's session automatically to function calls.
  window.JaqueCloud = Object.freeze({
    ready: cloudReady,
    getCurrentUser(){
      return user ? { id: user.id, username: profile?.username || getLocal().name || 'Jugador' } : null;
    },
    async submitMatchAction(action){
      await cloudReady;
      if(!sb) throw new Error('JAQUE Cloud no está disponible.');
      if(!user) throw new Error('Inicia sesión para jugar clasificatorias.');
      const {data,error}=await sb.functions.invoke('submit-match',{body:action});
      if(error) throw error;
      return data;
    }
  });
  async function init(){
    if(!configured){showAccount();resolveCloudReady();return;}
    try{
      if(!window.supabase){await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';s.onload=resolve;s.onerror=reject;document.head.appendChild(s);});}
      sb=window.supabase.createClient(cfg.url,cfg.anonKey);
      const {data}=await sb.auth.getSession();user=data.session?.user||null;
      if(user){profile=await ensureProfile(getLocal().name);}
      showAccount();
      sb.auth.onAuthStateChange(async(_event,session)=>{user=session?.user||null;if(user){profile=await ensureProfile(getLocal().name);showAccount();}else{profile=null;showAccount();}});
    }catch(e){status(e.message||'No se pudo iniciar JAQUE Cloud.');}
    finally{resolveCloudReady();}
  }
  init();
})();
