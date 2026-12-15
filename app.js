(()=>{'use strict';
const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s)),KEY='cs2server-state-v5',LEGACY_KEY='cs2server-state-v4';
const S={balance:120,favorites:[],items:[],history:[],messages:[{id:1,title:'Система',text:'Добро пожаловать в CS2 SERVER! Это демонстрационный профиль.',date:'Сегодня',unread:true},{id:2,title:'Обновления',text:'Новые карты и режимы скоро появятся в каталоге.',date:'Сегодня',unread:true}],cooldowns:{},purchases:[],currentPrivilege:'Bronze',steamProfile:'',theme:'auto',snow:true,sound:false,demoWardrobe:false,selected:null};
const skins=[{id:'ak-redline',name:'AK-47 | Redline',weapon:'AK',type:'rifle',rarity:'classified',wear:'Field-Tested',color:'linear-gradient(135deg,#232a30,#8b3231 52%,#1b2328)'},{id:'m4-printstream',name:'M4A1-S | Printstream',weapon:'M4',type:'rifle',rarity:'covert',wear:'Minimal Wear',color:'linear-gradient(135deg,#d6d7d3,#69757b 55%,#252d32)'},{id:'awp-asiimov',name:'AWP | Asiimov',weapon:'AWP',type:'sniper',rarity:'covert',wear:'Field-Tested',color:'linear-gradient(135deg,#f0eee2,#e78a39 50%,#242c37)'},{id:'glock-vogue',name:'Glock-18 | Vogue',weapon:'G',type:'pistol',rarity:'classified',wear:'Minimal Wear',color:'linear-gradient(135deg,#31233c,#d779a8 52%,#24233a)'},{id:'usp-kill',name:'USP-S | Kill Confirmed',weapon:'USP',type:'pistol',rarity:'covert',wear:'Field-Tested',color:'linear-gradient(135deg,#22343a,#b34a4c 58%,#20252a)'},{id:'ak-ice',name:'AK-47 | Ice Coaled',weapon:'AK',type:'rifle',rarity:'rare',wear:'Factory New',color:'linear-gradient(135deg,#9fe5dc,#398b91 50%,#334f70)'}];
function load(){
  try{
    const current=localStorage.getItem(KEY);
    const migrated=!current;
    const raw=current||localStorage.getItem(LEGACY_KEY)||localStorage.getItem('cs2server-state-v3')||localStorage.getItem('cs2server-state-v2')||localStorage.getItem('cs2server-state-v1')||'{}';
    const x=JSON.parse(raw);
    if(Number.isFinite(x.balance))S.balance=Math.max(0,x.balance);
    if(Array.isArray(x.favorites))S.favorites=x.favorites;
    if(Array.isArray(x.items))S.items=x.items;
    if(Array.isArray(x.history))S.history=x.history.slice(0,12);
    if(Array.isArray(x.messages))S.messages=x.messages;
    if(Array.isArray(x.purchases))S.purchases=x.purchases;
    if(typeof x.currentPrivilege==='string')S.currentPrivilege=x.currentPrivilege;
    if(typeof x.steamProfile==='string')S.steamProfile=x.steamProfile;
    if(['auto','holiday','mono'].includes(x.theme))S.theme=x.theme;
    if(typeof x.snow==='boolean')S.snow=x.snow;
    if(typeof x.sound==='boolean')S.sound=x.sound;
    S.cooldowns=migrated?{}:(x.cooldowns&&typeof x.cooldowns==='object'?x.cooldowns:{});
    if(migrated){if(!Number.isFinite(x.balance)||x.balance===120)S.balance=2500;save();}
  }catch(e){console.warn('Saved demo data unavailable',e);S.cooldowns={};}
}
function save(){try{localStorage.setItem(KEY,JSON.stringify({balance:S.balance,favorites:S.favorites,items:S.items,history:S.history,messages:S.messages,cooldowns:S.cooldowns,purchases:S.purchases,currentPrivilege:S.currentPrivilege,steamProfile:S.steamProfile,theme:S.theme,snow:S.snow,sound:S.sound}))}catch(e){toast('Не удалось сохранить данные в браузере.')}}
function autoTheme(){const m=new Date().getMonth();return m===11||m<=1?'holiday':'mono'}function theme(){return S.theme==='auto'?autoTheme():S.theme}
function applyTheme(){const h=theme()==='holiday';document.documentElement.dataset.theme=h?'holiday':'mono';$('#sideSeason').textContent=h?'Новогодний сезон':'Монохромный сезон';$('#sideSeasonNote').textContent=h?'Праздничное оформление':'Чёрно-белый стиль';$('#sideSeasonIcon').textContent=h?'✦':'◐';$('#heroSeason').textContent=h?'WINTER UPDATE':'MONOCHROME EDITION';$('#seasonBannerTitle').innerHTML=h?'WINTER<br>FESTIVAL':'MONO<br>CHROME';$('#seasonBannerFoot').textContent=h?'HOLIDAY EDITION':'BLACK & WHITE';$('#seasonBannerDesc').textContent=h?'Праздничная атмосфера сообщества':'Минималистичный сезонный стиль';$('#themeSelect').value=S.theme;$('#themeHint').textContent=S.theme==='auto'?(h?'Авто: новогодняя тема (декабрь — февраль).':'Авто: чёрно-белая тема (март — ноябрь).'):(h?'Вручную включена новогодняя тема.':'Вручную включена чёрно-белая тема.');snow()}
function snow(){const host=$('#snowLayer');if(!S.snow||theme()!=='holiday'){host.innerHTML='';return}if(host.childElementCount)return;for(let i=0;i<25;i++){const f=document.createElement('span');f.className='flake';f.textContent=i%5===0?'✦':'•';f.style.left=Math.random()*100+'%';f.style.animationDuration=9+Math.random()*13+'s';f.style.animationDelay=-Math.random()*20+'s';host.append(f)}}
function toast(t){const e=document.createElement('div');e.className='toast';e.textContent=t;$('#toastRegion').append(e);setTimeout(()=>e.remove(),3200)}
function closeModal(){$('#modal').classList.add('hidden')}
function modal(icon,title,text,result){$('#modalIcon').textContent=icon;$('#modalEyebrow').textContent='CS2 SERVER';$('#modalTitle').textContent=title;$('#modalText').textContent=text;$('#modalResult').classList.toggle('hidden',!result);$('#modalResult').innerHTML=result||'';$('#modal').classList.remove('hidden')}
function go(p){const names={home:'Главная',maps:'Карты',skins:'Скин-чейнджер',shop:'Магазин',cases:'Бесплатные кейсы',profile:'Профиль'};if(!names[p])return;$$('.page').forEach(x=>x.classList.toggle('active',x.id==='page-'+p));$$('.nav,.subnav button').forEach(x=>x.classList.toggle('active',x.dataset.page===p));$('#crumb').textContent=names[p];$('#sidebar').classList.remove('open');if(p==='profile')profile();if(p==='cases'){renderCases();timers()}if(p==='skins')skinGate();window.scrollTo({top:0,behavior:'smooth'})}
function balance(){
  const ids=['topBalance','homeBalance','profileBalance'];
  ids.forEach((id,i)=>{const e=$('#'+id);if(e)e.textContent=i===1?S.balance+' ₽':S.balance});
  $('#homeFavs').innerHTML=S.favorites.length+' <i>MAPS</i>';
  $('#profileFavCount').textContent=S.favorites.length;
  $('#profileItemCount').textContent=S.items.length;
  $('#profileRoleLabel').textContent=(S.currentPrivilege||'Bronze').toUpperCase()+' MEMBER · DEMO';
  const top=$('#steamTop');if(top)top.innerHTML='◉ <span>'+(S.steamProfile?'Steam: ссылка сохранена':'Вход Steam · скоро')+'</span>';
  $$('[data-favorite]').forEach(b=>{const on=S.favorites.includes(b.dataset.favorite);b.classList.toggle('active',on);b.textContent=on?'♥':'♡'});
}
function profile(){
  balance();renderInbox();renderCollection();renderPrivilegeCollection();
  $('#notifyDot').style.display=S.messages.some(x=>x.unread)?'block':'none';
  $('#themeSelect').value=S.theme;$('#snowToggle').checked=S.snow;$('#soundToggle').checked=S.sound;
  $('#steamAccountStatus').textContent=S.steamProfile?'Публичная ссылка Steam добавлена (не подтверждена)':'Steam: не привязан';
}
function renderPrivilegeCollection(){
  const host=$('#privilegeCollection');if(!host)return;host.innerHTML='';
  if(!S.purchases.length){host.innerHTML='<p class="hint">Пока нет приобретённых привилегий.</p>';return}
  S.purchases.slice().reverse().forEach(p=>{const row=document.createElement('div');row.className='history-row';const title=document.createElement('b');title.textContent=p.name+(p.name==='Разбан'?' — демо-заявка':'');const date=document.createElement('small');date.textContent=p.date+' · '+p.price+' ₽ DEMO';row.append(title,date);host.append(row)});
}
function renderInbox(){const host=$('#inbox');host.innerHTML='';S.messages.forEach(m=>{const row=document.createElement('div');row.className='inbox-row'+(m.unread?' unread':'');const copy=document.createElement('div');const b=document.createElement('b');b.textContent=m.title;const p=document.createElement('p');p.textContent=m.text;const sm=document.createElement('small');sm.textContent=m.date;copy.append(b,p,sm);const btn=document.createElement('button');btn.className='read-btn';btn.textContent=m.unread?'Прочитано':'Прочитано ✓';btn.disabled=!m.unread;btn.onclick=()=>{m.unread=false;save();profile()};row.append(copy,btn);host.append(row)});$('#notifyDot').style.display=S.messages.some(x=>x.unread)?'block':'none';$('#unreadCount').textContent=S.messages.filter(x=>x.unread).length+' новых'}
function renderCollection(){const h=$('#collection');h.innerHTML='';if(!S.items.length){h.innerHTML='<p class="hint">Пока нет предметов. Попробуй бесплатные кейсы.</p>';return}S.items.slice().reverse().forEach(x=>{const r=document.createElement('div');r.className='history-row';const b=document.createElement('b');b.textContent=x.name;const sm=document.createElement('small');sm.textContent=x.rarity;r.append(b,sm);h.append(r)})}
function filterMaps(){const q=$('#mapSearch').value.toLowerCase().trim(),f=$('#mapFilters .active')?.dataset.filter||'all';let n=0;$$('.map-card').forEach(c=>{const ok=(c.dataset.search+' '+c.innerText).toLowerCase().includes(q)&&(f==='all'||c.dataset.category===f);c.classList.toggle('hidden',!ok);if(ok)n++});$('#mapsEmpty').classList.toggle('hidden',n!==0)}
function skinGate(){$('#skinGate').classList.toggle('hidden',S.demoWardrobe);$('#skinDemo').classList.toggle('hidden',!S.demoWardrobe);if(S.demoWardrobe)renderSkins()}
function renderSkins(){const q=$('#skinSearch').value.toLowerCase(),t=$('#skinType').value,r=$('#skinRarity').value,host=$('#skinGrid');host.innerHTML='';skins.filter(s=>(s.name.toLowerCase().includes(q)||s.weapon.toLowerCase().includes(q))&&(t==='all'||s.type===t)&&(r==='all'||s.rarity===r)).forEach(s=>{const b=document.createElement('button');b.className='skin-item'+(S.selected===s.id?' selected':'');const sw=document.createElement('div');sw.className='swatch';sw.style.background=s.color;sw.textContent=s.weapon;const name=document.createElement('b');name.textContent=s.name;const meta=document.createElement('small');meta.textContent=s.wear+' · '+s.rarity.toUpperCase();b.append(sw,name,meta);b.onclick=()=>{S.selected=s.id;renderSkins();$('#weaponArt').textContent=s.weapon;$('#weaponArt').style.background=s.color;$('#weaponArt').style.webkitBackgroundClip='text';$('#weaponArt').style.color='transparent';$('#previewName').textContent=s.name;$('#previewMeta').textContent=s.wear+' · '+s.rarity.toUpperCase()};host.append(b)});if(!host.childElementCount)host.innerHTML='<p class="hint">Скины не найдены.</p>'}
function renderCases(){
  renderHistory();
  $$$('.open-case').forEach(button=>{
    const blocked=Number(S.cooldowns[button.dataset.case]||0)>Date.now();
    button.disabled=blocked;
    button.textContent=blocked?'Уже открыто':'Открыть бесплатно ↗';
  });
}
function timers(){
  ['case1','case2'].forEach(id=>{
    const end=Number(S.cooldowns[id]||0),left=end-Date.now(),label=$('#timer-'+id),btn=$('.open-case[data-case="'+id+'"]');
    if(btn&&btn.dataset.opening==='1')return;
    if(left<=0){label.textContent='Доступен сейчас';label.classList.remove('cooling');if(btn){btn.disabled=false;btn.textContent='Открыть бесплатно ↗'}}
    else{const h=Math.floor(left/36e5),m=Math.floor(left%36e5/6e4),s=Math.floor(left%6e4/1e3);label.textContent='Повторно через '+[h,m,s].map(x=>String(x).padStart(2,'0')).join(':');label.classList.add('cooling');if(btn){btn.disabled=true;btn.textContent='Уже открыт'}}
  });
}
function renderHistory(){const h=$('#caseHistory');h.innerHTML='';if(!S.history.length){h.textContent='Здесь появится история твоих открытий.';return}S.history.slice(0,8).forEach(x=>{const r=document.createElement('div');r.className='history-row';const ic=document.createElement('span');ic.textContent='✦';const d=document.createElement('div');const b=document.createElement('b');b.textContent=x.caseName+' — '+x.reward;const sm=document.createElement('small');sm.textContent=x.detail;d.append(b,sm);const t=document.createElement('time');t.textContent=x.date;r.append(ic,d,t);h.append(r)})}
const CASE_REWARDS={
  case1:{name:'Frostline Pattern',detail:'Бесплатная текстура оформления профиля',rarity:'Косметическая'},
  case2:{name:'Aurora Finish',detail:'Бесплатная текстура оформления профиля',rarity:'Косметическая'}
};
const REEL_PATTERNS=[
  ['Frostline Pattern','linear-gradient(135deg,#b7d9e8,#536e94,#eaf4f7)'],
  ['Aurora Finish','linear-gradient(135deg,#7ab5b0,#473d89,#c6b0eb)'],
  ['Silver Grid','linear-gradient(135deg,#b9c0c9,#505861,#eef1f5)'],
  ['Winter Glow','linear-gradient(135deg,#b8e2dd,#5e93a2,#e3f2ed)'],
  ['Night Pixel','linear-gradient(135deg,#252c45,#6d4c8f,#a9b6d9)']
];
function buildCaseReel(caseId,reward){
  const host=$('#roll-'+caseId),viewport=$('#roll-window-'+caseId),track=$('#roll-track-'+caseId);
  if(!host||!viewport||!track)return;
  host.classList.remove('hidden');track.innerHTML='';track.style.transition='none';track.style.transform='translateX(0)';
  const finalIndex=17;
  for(let i=0;i<22;i++){
    const entry=i===finalIndex?[reward.name,'linear-gradient(135deg,#d4e9f0,#577f9c,#f4f8ff)']:REEL_PATTERNS[(i*3+caseId.length)%REEL_PATTERNS.length];
    const card=document.createElement('div');card.className='reel-item'+(i===finalIndex?' reel-winner':'');
    const swatch=document.createElement('div');swatch.className='reel-swatch';swatch.style.background=entry[1];
    const name=document.createElement('b');name.textContent=entry[0];
    card.append(swatch,name);track.append(card);
  }
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    const target=track.children[finalIndex];
    if(!target)return;
    const offset=Math.max(0,target.offsetLeft+target.offsetWidth/2-viewport.clientWidth/2);
    track.style.transition='transform 3.25s cubic-bezier(.10,.78,.12,1)';
    track.style.transform='translateX(-'+offset+'px)';
  }));
}
function openCase(id){
  const button=$('.open-case[data-case="'+id+'"]'),card=button?button.closest('.case-card'):null;
  if(!CASE_REWARDS[id])return;
  if((S.cooldowns[id]||0)>Date.now()||(button&&button.dataset.opening==='1')){toast('Кейс пока недоступен.');return}
  if(button){button.disabled=true;button.dataset.opening='1';button.textContent='Прокрутка карточек…'}
  if(card)card.classList.add('opening');
  const reward=CASE_REWARDS[id],caseName=id==='case1'?'Daily Supply':'Weekly Cache';
  const cooldown=(id==='case1'?24:48)*36e5;
  S.cooldowns[id]=Date.now()+cooldown;
  save();timers();buildCaseReel(id,reward);
  window.setTimeout(()=>{
    if(card)card.classList.remove('opening');
    if(button){delete button.dataset.opening;button.textContent='Уже открыто'}
    if(!S.items.some(item=>item.name===reward.name))S.items.push({name:reward.name,rarity:reward.rarity});
    S.history.unshift({caseName,reward:reward.name,detail:reward.detail,date:new Date().toLocaleString('ru-RU')});
    S.history=S.history.slice(0,12);save();balance();renderCollection();renderCases();timers();profile();
    modal('✦','Демо-награда открыта','Награда заранее указана в карточке кейса. Это бесплатный косметический предмет без денежной стоимости.','<b>'+escapeHtml(reward.name)+'</b><small>'+escapeHtml(reward.detail)+'</small>');
  },3400);
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function buyPrivilege(name,price){
  const already=S.purchases.some(p=>p.name===name);
  if(already){modal('✓','Уже приобретено','Эта привилегия уже есть в твоём локальном демо-профиле.');return}
  if(S.balance<price){modal('₽','Недостаточно рублей (демо)','Для покупки '+name+' нужно '+price+' ₽ DEMO. Текущий баланс: '+S.balance+' ₽ DEMO. Реального пополнения в этой версии нет.');return}
  S.balance-=price;
  S.purchases.push({name,price,date:new Date().toLocaleDateString('ru-RU')});
  const ranks=['Bronze','Gold','Diamond','Admin','Sponsor'];
  if(ranks.includes(name)&&ranks.indexOf(name)>ranks.indexOf(S.currentPrivilege))S.currentPrivilege=name;
  save();balance();profile();
  const note=name==='Разбан'?'Создана только демонстрационная заявка. Настоящий бан не снимается.':(name==='Admin'?'Это только отметка в демо-профиле и не даёт реальных прав администратора.':'Привилегия добавлена в локальный демо-профиль.');
  modal('✓','Покупка в демо выполнена',name+' добавлена. Списано '+price+' ₽ виртуального демо-баланса. '+note);
}
function connectSteamProfile(){
  modal('◉','Вход через Steam пока не подключён',
    'Эта версия работает на статическом GitHub Pages и не имеет сервера для проверки Steam OpenID. Поэтому настоящий вход и регистрация через Steam пока недоступны. Пароль и код Steam здесь вводить нельзя.',
    '<p class="steam-input-note">Пока можно пользоваться гостевым режимом. При желании добавь ссылку на публичный Steam-профиль — она будет только отображаться, но не подтвердит владение аккаунтом.</p><label class="steam-input-label" for="steamProfileInput">ПУБЛИЧНАЯ ССЫЛКА STEAM</label><input id="steamProfileInput" class="steam-profile-input" type="url" placeholder="https://steamcommunity.com/id/..." value="'+escapeHtml(S.steamProfile)+'"><button id="steamProfileSave" class="btn primary steam-save">Сохранить ссылку</button><a class="steam-official-link" href="https://steamcommunity.com/login/home/" target="_blank" rel="noopener">Открыть официальный Steam</a>');
  $('#steamProfileSave').onclick=()=>{
    const raw=$('#steamProfileInput').value.trim();let u;
    try{u=new URL(raw)}catch(e){toast('Введи корректную ссылку Steam.');return}
    const host=['steamcommunity.com','www.steamcommunity.com'].includes(u.hostname.toLowerCase());
    const parts=u.pathname.split('/').filter(Boolean);
    const validPath=parts.length===2&&((parts[0]==='id'&&parts[1].length>0)||(parts[0]==='profiles'&&parts[1].length===17&&Array.from(parts[1]).every(ch=>ch>='0'&&ch<='9')));
    if(u.protocol!=='https:'||!host||!validPath){toast('Подойдёт steamcommunity.com/id/... или /profiles/17 цифр.');return}
    S.steamProfile='https://steamcommunity.com'+u.pathname.replace(/\/$/,'');
    save();profile();closeModal();toast('Ссылка сохранена локально. Steam-вход не подтверждён.');
  };
}
let audioCtx=null,musicMaster=null,musicTimer=null,musicStep=0;
const musicChords=[[130.81,164.81,196.00],[110.00,130.81,164.81],[98.00,123.47,146.83],[116.54,146.83,174.61]];
function playAmbientBar(){
  if(!audioCtx||!musicMaster)return;
  const now=audioCtx.currentTime,chord=musicChords[musicStep%musicChords.length];musicStep++;
  chord.forEach((hz,i)=>{
    const osc=audioCtx.createOscillator(),gain=audioCtx.createGain();
    osc.type='sine';osc.frequency.value=hz*(i===0?1:2);
    gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(i===0?0.14:0.07,now+1.1);gain.gain.setValueAtTime(i===0?0.045:0.019,now+3.2);gain.gain.linearRampToValueAtTime(0,now+4.5);
    osc.connect(gain);gain.connect(musicMaster);osc.start(now);osc.stop(now+4.6);
  });
  const melody=[chord[2]*2,chord[1]*2,chord[0]*4,chord[1]*2];
  melody.forEach((hz,i)=>{
    const start=now+0.35+i*0.82,osc=audioCtx.createOscillator(),gain=audioCtx.createGain();
    osc.type='triangle';osc.frequency.value=hz;
    gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(0.048,start+0.18);gain.gain.exponentialRampToValueAtTime(0.0001,start+0.72);
    osc.connect(gain);gain.connect(musicMaster);osc.start(start);osc.stop(start+0.75);
  });
}
function setMusicButtons(on){
  ['#musicToggle','#heroMusicToggle'].forEach(sel=>{
    const b=$(sel);if(!b)return;
    b.classList.toggle('playing',on);
    b.setAttribute('aria-pressed',String(on));
    b.innerHTML=on?'♫ <span>Музыка: ВКЛ</span>':'♫ <span>Включить музыку</span>';
  });
}
async function toggleMusic(){
  const button=$('#musicToggle');
  try{
    if(musicTimer){clearInterval(musicTimer);musicTimer=null;if(musicMaster)musicMaster.gain.setTargetAtTime(0,audioCtx.currentTime,0.2);button.classList.remove('playing');button.setAttribute('aria-pressed','false');button.innerHTML='♫ <span>Музыка: выкл.</span>';return}
    const AudioCtor=window.AudioContext||window.webkitAudioContext;if(!AudioCtor){toast('Этот браузер не поддерживает фоновую музыку.');return}
    if(!audioCtx)audioCtx=new AudioCtor();if(audioCtx.state==='suspended')await audioCtx.resume();
    musicMaster=audioCtx.createGain();musicMaster.gain.value=0.85;musicMaster.connect(audioCtx.destination);musicStep=0;playAmbientBar();musicTimer=setInterval(playAmbientBar,4600);
    setMusicButtons(true);toast('Музыка включена. Проверь громкость устройства и вкладки.');
  }catch(e){toast('Не удалось запустить музыку. Проверь настройки звука браузера.')}
}
function bind(){
  const listen=(selector,eventName,handler)=>{const element=$(selector);if(element)element.addEventListener(eventName,handler)};
  document.addEventListener('click',event=>{
    const pageButton=event.target.closest('[data-page]');
    if(pageButton){event.preventDefault();go(pageButton.dataset.page);return}
    const goButton=event.target.closest('[data-go]');
    if(goButton){event.preventDefault();go(goButton.dataset.go);return}
    if(event.target.closest('#mobileMenu')){$('#sidebar').classList.toggle('open');return}
    if(event.target.closest('#profileShortcut')||event.target.closest('#inboxShortcut')){go('profile');return}
    if(event.target.closest('#musicToggle')||event.target.closest('#heroMusicToggle')){toggleMusic();return}
    if(event.target.closest('#steamTop')||event.target.closest('#steamProfileAction')){connectSteamProfile();return}
    if(event.target.closest('#skinSteam')){modal('◉','Вход Steam пока не подключён','Для настоящей авторизации нужна серверная проверка Steam OpenID. На статическом GitHub Pages вход не может быть подтверждён. Используй гостевой режим; пароль Steam здесь вводить нельзя.');return}
    if(event.target.closest('#demoWardrobe')){S.demoWardrobe=true;skinGate();toast('Открыт гостевой предпросмотр.');return}
    if(event.target.closest('#resetSkin')){S.selected=null;$('#weaponArt').textContent='AK';$('#weaponArt').style.color='';$('#weaponArt').style.background='';$('#previewName').textContent='Не выбран';$('#previewMeta').textContent='Выбери текстуру из каталога';renderSkins();return}
    const filter=event.target.closest('#mapFilters button');
    if(filter){$$('#mapFilters button').forEach(x=>x.classList.toggle('active',x===filter));filterMaps();return}
    const favorite=event.target.closest('[data-favorite]');
    if(favorite){const name=favorite.dataset.favorite;S.favorites=S.favorites.includes(name)?S.favorites.filter(x=>x!==name):S.favorites.concat(name);save();balance();toast(S.favorites.includes(name)?'Добавлено в избранное.':'Удалено из избранного.');return}
    const map=event.target.closest('[data-map]');
    if(map){const name=map.dataset.map;const descriptions={'Winter Mirage':'Зимняя версия окружения Mirage. Скриншот в карточке показывает атмосферу карты.','Bunnyhop':'Тренировочная трасса с платформами для режима Bunnyhop.','Random Cheats':'Название идеи пользовательской карты/режима из каталога. Это только название карты, не чит-программа.'};modal('▦',name,descriptions[name]||'Описание скоро появится.');return}
    const product=event.target.closest('.buy');
    if(product){buyPrivilege(product.dataset.product,Number(product.dataset.price));return}
    const caseButton=event.target.closest('.open-case');
    if(caseButton){openCase(caseButton.dataset.case);return}
    if(event.target.closest('#modalClose')||event.target.closest('#modalOk')){closeModal();return}
    if(event.target===$('#modal')){closeModal();return}
  });
  // Explicit button handlers: keep store and free cases reliable on touch devices too.
  $$('.buy').forEach(button=>{
    button.type='button';
    button.addEventListener('click',event=>{
      event.preventDefault();event.stopPropagation();
      buyPrivilege(button.dataset.product,Number(button.dataset.price));
    });
  });
  $$('.open-case').forEach(button=>{
    button.type='button';
    button.addEventListener('click',event=>{
      event.preventDefault();event.stopPropagation();
      openCase(button.dataset.case);
    });
  });
  listen('#resetSkin','click',()=>{S.selected=null;$('#weaponArt').textContent='AK';$('#weaponArt').style.color='';$('#weaponArt').style.background='';$('#previewName').textContent='Не выбран';$('#previewMeta').textContent='Выбери текстуру из каталога';renderSkins()});
  listen('#skinSearch','input',renderSkins);listen('#skinType','change',renderSkins);listen('#skinRarity','change',renderSkins);
  listen('#mapSearch','input',filterMaps);
  listen('#themeSelect','change',event=>{S.theme=event.target.value;save();applyTheme();toast('Настройки темы сохранены.')});
  listen('#snowToggle','change',event=>{S.snow=event.target.checked;save();snow()});
  listen('#soundToggle','change',event=>{S.sound=event.target.checked;save()});
  listen('#modalClose','click',closeModal);listen('#modalOk','click',closeModal);
  document.addEventListener('keydown',event=>{if(event.key==='Escape'){closeModal();$('#sidebar').classList.remove('open')}});
}
function init(){load();bind();applyTheme();balance();profile();renderCases();timers();setInterval(()=>{timers();if(S.theme==='auto')applyTheme()},1000);window.addEventListener('focus',timers)}
init()})();