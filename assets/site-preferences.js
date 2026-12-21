(() => {
'use strict';
const SITE_ROOT=new URL('..',document.currentScript?.src||location.href).href,siteUrl=p=>new URL(p,SITE_ROOT).href;
const PREF_KEY='technology-grade5:preferences:v1',PROGRESS_KEY='technology-grade5:achievements:v1';
const DEFAULTS={soundEnabled:true,volume:0.8,fontSize:'normal',highContrast:false,reduceMotion:false};
const clamp=(v,min,max)=>Math.min(max,Math.max(min,Number(v)));
function readPrefs(){try{const p=JSON.parse(localStorage.getItem(PREF_KEY)||'{}')||{};return {...DEFAULTS,...p,fontSize:['normal','large','xlarge'].includes(p.fontSize)?p.fontSize:(p.large?'large':'normal'),volume:clamp(p.volume??.8,0,1),soundEnabled:p.soundEnabled!==false,highContrast:!!p.highContrast,reduceMotion:!!(p.reduceMotion??p.reduce)};}catch{return {...DEFAULTS};}}
let prefs=readPrefs();const playedMedia=new Set();const enhancedDocs=new WeakSet(),observedDocs=new WeakSet(),audioContexts=new Set();
function cssText(){return [
':root[data-font-size="large"]{font-size:18px!important}',
':root[data-font-size="xlarge"]{font-size:20px!important}',
':root[data-high-contrast] body{background:#fff!important;color:#111!important}',
':root[data-high-contrast] body :is(h1,h2,h3,h4,p,li,label,span,strong,small,summary,figcaption){color:#111!important}',
':root[data-high-contrast] body :is(section,article,header,footer,dialog,.card,.scene-card,.lesson,.unit-card,.preferences label){background:#fff!important;border-color:#111!important}',
':root[data-high-contrast] body a{color:#00008b!important;text-decoration:underline!important}',
':root[data-high-contrast] body button{background:#111!important;color:#fff!important;border:2px solid #111!important}',
':root[data-high-contrast] body :is(input,select,textarea){background:#fff!important;color:#111!important;border:2px solid #111!important}',
':root[data-reduced],:root[data-reduced] *,:root[data-reduced] *::before,:root[data-reduced] *::after{scroll-behavior:auto!important;animation:none!important;transition:none!important}',
'#settings:not([open]){display:none!important}',
'#settings[open]{display:flex!important;flex-direction:column;position:fixed;inset:0;margin:auto;width:min(460px,calc(100vw - 24px));max-width:calc(100vw - 24px);height:min(760px,calc(100dvh - 32px));max-height:calc(100dvh - 32px);min-height:0;overflow:hidden;box-sizing:border-box}',
'#settings::backdrop{background:rgba(35,25,22,.42);backdrop-filter:blur(2px)}',
'#settings .dialog-head{flex:0 0 auto}',
'#settings .preferences{flex:1 1 auto;min-height:0;max-height:none;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:8px 2px;scrollbar-width:thin}',
'#settings form:last-child{flex:0 0 auto;padding-top:8px;background:inherit}',
'#settings form:last-child .action{min-height:44px}',
'@media(max-width:600px){#settings[open]{width:calc(100vw - 20px);max-width:calc(100vw - 20px);height:calc(100dvh - 20px);max-height:calc(100dvh - 20px)}}',
'#settings .pref-section-title{margin:5px 3px 0;color:var(--vr-olive);font-size:.92rem;font-weight:900}',
'#settings .pref-range-row,#settings .pref-select-row{display:flex;align-items:center;gap:12px;min-height:56px;padding:10px 14px;border-radius:var(--vr-r);background:var(--vr-sand);border:1px solid var(--vr-line);font-weight:700}',
'#settings .pref-range-row>span:nth-child(2),#settings .pref-select-row>span:nth-child(2){flex:1}',
'#settings input[type="range"]{width:105px;accent-color:var(--vr-olive);cursor:pointer}',
'#settings output{min-width:38px;text-align:center;color:var(--vr-burgundy);font-variant-numeric:tabular-nums}',
'#settings select{max-width:138px;min-height:36px;padding:5px 8px;border:1px solid var(--vr-line);border-radius:9px;background:#fffaf0;color:var(--vr-ink);font:inherit;font-size:.88rem}',
'#settings .pref-guide-link,#settings .pref-teacher-link{display:flex;align-items:center;gap:10px;min-height:48px;padding:9px 13px;border:1px solid var(--vr-line);border-radius:var(--vr-r);background:#fffaf0;color:var(--vr-ink);text-decoration:none;font-weight:800}',
'#settings .pref-guide-link .vr-ic,#settings .pref-teacher-link .vr-ic{width:21px;height:21px;color:var(--vr-olive);flex:none}',
'#settings .pref-teacher-link:disabled{opacity:.58;cursor:not-allowed}',
'#settings .settings-actions{display:grid;gap:8px;padding-top:3px}',
'#settings .settings-actions button{min-height:43px;border-radius:12px;padding:8px 12px;font:inherit;font-weight:800;cursor:pointer}',
'#settings #restore-defaults{border:1px solid var(--vr-olive);background:var(--vr-olive-wash);color:var(--vr-olive)}',
'#settings #restart-journey{border:1px solid #9b2d48;background:#fff1f2;color:#751a35}',
'@media(max-width:520px){#settings input[type="range"]{width:82px}#settings select{max-width:122px}}'
].join('\n');}
function applyRoot(doc){const r=doc?.documentElement;if(!r)return;r.setAttribute('data-font-size',prefs.fontSize);r.toggleAttribute('data-large',prefs.fontSize!=='normal');r.toggleAttribute('data-xlarge',prefs.fontSize==='xlarge');r.toggleAttribute('data-high-contrast',prefs.highContrast);r.toggleAttribute('data-reduced',prefs.reduceMotion);}
/* Respect the page's own muted state (silent iOS unlock warm-ups set muted=true on purpose).
   The global switch only adds a mute it can later remove; it never un-mutes what the page muted. */
function applyMute(media){if(!prefs.soundEnabled){if(!media.muted){media.muted=true;media.__grade5ForcedMute=true;}}else if(media.__grade5ForcedMute){media.__grade5ForcedMute=false;media.muted=false;}}
function applyAudio(doc){if(!doc)return;for(const media of doc.querySelectorAll('audio,video')){try{media.volume=prefs.volume;applyMute(media);}catch{}}}
function patchMedia(win){try{const P=win.HTMLMediaElement?.prototype;if(!P||P.__grade5VolumePatched)return;const play=P.play;Object.defineProperty(P,'__grade5VolumePatched',{value:true});P.play=function(...args){try{playedMedia.add(this);this.volume=prefs.volume;applyMute(this);}catch{}return play.apply(this,args);};}catch{}}
function patchAudioContext(win){try{const C=win.AudioContext||win.webkitAudioContext;if(!C||C.prototype.__grade5VolumePatched)return;const proto=C.prototype,createGain=proto.createGain;Object.defineProperty(proto,'__grade5VolumePatched',{value:true});proto.createGain=function(){const node=createGain.call(this);let master=this.__grade5Master;if(!master){master=createGain.call(this);master.gain.value=prefs.soundEnabled?prefs.volume:0;master.connect(this.destination);Object.defineProperty(this,'__grade5Master',{value:master,writable:true});audioContexts.add(master);}const connect=node.connect.bind(node);node.connect=(destination,...args)=>connect(destination===this.destination?master:destination,...args);return node;};}catch{}}
function refreshAudioContexts(){for(const master of audioContexts){try{master.gain.setTargetAtTime(prefs.soundEnabled?prefs.volume:0,master.context.currentTime,.02);}catch{try{master.gain.value=prefs.soundEnabled?prefs.volume:0;}catch{}}}}
function syncSettings(doc){const sound=doc.getElementById('sound-enabled'),volume=doc.getElementById('volume-level'),font=doc.getElementById('font-size-level'),contrast=doc.getElementById('high-contrast'),motion=doc.getElementById('reduce-motion'),out=doc.getElementById('volume-value');if(sound)sound.checked=prefs.soundEnabled;if(volume)volume.value=String(Math.round(prefs.volume*100));if(out)out.textContent=Math.round(prefs.volume*100)+'%';if(font)font.value=prefs.fontSize;if(contrast)contrast.checked=prefs.highContrast;if(motion)motion.checked=prefs.reduceMotion;}
function applyDocument(doc,win){if(!doc?.documentElement)return;applyRoot(doc);applyAudio(doc);if(win){patchAudioContext(win);patchMedia(win);}const style=doc.getElementById('technology-grade5-accessibility-styles')||doc.createElement('style');style.id='technology-grade5-accessibility-styles';style.textContent=cssText();if(!style.parentNode)doc.head?.appendChild(style);injectSettings(doc,win);syncSettings(doc);if(!observedDocs.has(doc)){observedDocs.add(doc);const Observer=win?.MutationObserver||MutationObserver;new Observer(records=>{for(const rec of records)for(const node of rec.addedNodes)if(node.nodeType===1){if(node.matches?.('iframe'))bindFrame(node);node.querySelectorAll?.('iframe').forEach(bindFrame);}}).observe(doc.documentElement,{childList:true,subtree:true});doc.addEventListener('click',event=>{const button=event.target.closest?.('#btn-sound-toggle');if(button){event.preventDefault();event.stopImmediatePropagation();prefs.soundEnabled=!prefs.soundEnabled;save();button.setAttribute('aria-pressed',String(prefs.soundEnabled));button.innerHTML='<svg class="vr-ic" aria-hidden="true" focusable="false"><use href="#'+(prefs.soundEnabled?'vr-i-sound':'vr-i-mute')+'"/></svg> الصوت: '+(prefs.soundEnabled?'يعمل':'صامت');}},true);}}
function applyFrame(frame){try{frame.contentWindow?.postMessage({type:'technology-grade5:preferences-sync',preferences:prefs},'*');}catch{}try{const doc=frame.contentDocument,win=frame.contentWindow;if(!doc?.documentElement)return;applyDocument(doc,win);applyAudio(doc);doc.querySelectorAll('iframe').forEach(child=>{bindFrame(child);applyFrame(child);});}catch{}}
function bindFrame(frame){if(frame.dataset.grade5PreferencesBound)return;frame.dataset.grade5PreferencesBound='1';frame.addEventListener('load',()=>applyFrame(frame));applyFrame(frame);}
function applyEverywhere(){for(const media of playedMedia){try{media.volume=prefs.volume;applyMute(media);}catch{}}applyDocument(document,window);document.querySelectorAll('iframe').forEach(frame=>{bindFrame(frame);applyFrame(frame);});refreshAudioContexts();}
function save(){try{localStorage.setItem(PREF_KEY,JSON.stringify({...prefs,large:prefs.fontSize!=='normal',reduce:prefs.reduceMotion}));}catch{}applyEverywhere();window.dispatchEvent(new CustomEvent('technology-grade5:preferences-change',{detail:{...prefs}}));}
function update(patch){prefs={...prefs,...patch};save();}
function injectSettings(doc,win){
 const dialog=doc.getElementById('settings'),box=dialog?.querySelector('.preferences');
 if(!box||enhancedDocs.has(doc))return;enhancedDocs.add(doc);
 box.innerHTML=[
 '<label><span class="vr-pref-ic"><svg class="vr-ic" aria-hidden="true"><use href="#vr-i-sound"/></svg></span><span>تشغيل الصوتيات</span><input id="sound-enabled" type="checkbox" role="switch"></label>',
 '<label class="pref-range-row"><span class="vr-pref-ic"><svg class="vr-ic" aria-hidden="true"><use href="#vr-i-sound"/></svg></span><span>مستوى الصوت</span><input id="volume-level" type="range" min="0" max="100" step="5" value="80" aria-label="مستوى الصوت"><output id="volume-value" for="volume-level">80%</output></label>',
 '<label class="pref-select-row"><span class="vr-pref-ic"><svg class="vr-ic" aria-hidden="true"><use href="#vr-i-textsize"/></svg></span><span>حجم الخط</span><select id="font-size-level" aria-label="حجم الخط"><option value="normal">عادي</option><option value="large">كبير</option><option value="xlarge">كبير جدًا</option></select></label>',
 '<label><span class="vr-pref-ic"><svg class="vr-ic" aria-hidden="true"><use href="#vr-i-palette"/></svg></span><span>التباين العالي</span><input id="high-contrast" type="checkbox" role="switch"></label>',
 '<label><span class="vr-pref-ic"><svg class="vr-ic" aria-hidden="true"><use href="#vr-i-motion"/></svg></span><span>تقليل الحركة</span><input id="reduce-motion" type="checkbox" role="switch"></label>',
 '<div class="pref-section-title">الأدلة والمساعدة</div>',
 '<a class="pref-guide-link" href="'+siteUrl('docs/user-guide.html')+'" target="_blank" rel="noopener"><svg class="vr-ic" aria-hidden="true"><use href="#vr-i-book"/></svg><span>دليل استخدام الموقع</span></a>',
 '<a class="pref-teacher-link" id="teacher-guide-button" href="'+siteUrl('teacher-guide.html')+'" target="_blank" rel="noopener"><svg class="vr-ic" aria-hidden="true"><use href="#vr-i-book"/></svg><span>دليل المعلم</span></a>',
 '<div class="pref-section-title">إدارة الرحلة</div>',
 '<div class="settings-actions"><button id="restore-defaults" type="button">استعادة الإعدادات الافتراضية</button><button id="restart-journey" type="button">إعادة بدء الرحلة وحذف التقدم</button></div>',
 '<p id="settings-status" role="status" aria-live="polite" style="margin:0;text-align:center;font-size:.82rem;color:var(--vr-muted)"></p>'
 ].join('');
 const $=id=>doc.getElementById(id),sound=$('sound-enabled'),volume=$('volume-level'),font=$('font-size-level'),contrast=$('high-contrast'),motion=$('reduce-motion');
 const openSettings=event=>{
   const trigger=event.target.closest?.('[data-dialog="settings"]');
   if(!trigger||!dialog)return;
   event.preventDefault();event.stopImmediatePropagation();
   if(!dialog.open){try{dialog.showModal();}catch(error){console.warn('تعذّر فتح نافذة الإعدادات.',error);}}
 };
 doc.addEventListener('click',openSettings,true);
 dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
 dialog.addEventListener('cancel',()=>{});

 function sync(){sound.checked=prefs.soundEnabled;volume.value=String(Math.round(prefs.volume*100));$('volume-value').textContent=volume.value+'%';font.value=prefs.fontSize;contrast.checked=prefs.highContrast;motion.checked=prefs.reduceMotion;}
 sound.addEventListener('change',()=>update({soundEnabled:sound.checked}));
 volume.addEventListener('input',()=>{prefs.volume=clamp(volume.value,0,100)/100;$('volume-value').textContent=volume.value+'%';try{localStorage.setItem(PREF_KEY,JSON.stringify({...prefs,large:prefs.fontSize!=='normal',reduce:prefs.reduceMotion}));}catch{}applyEverywhere();refreshAudioContexts();});
 font.addEventListener('change',()=>update({fontSize:font.value}));
 contrast.addEventListener('change',()=>update({highContrast:contrast.checked}));
 motion.addEventListener('change',()=>update({reduceMotion:motion.checked}));
 
 $('restore-defaults').addEventListener('click',()=>{prefs={...DEFAULTS};save();$('settings-status').textContent='تمت استعادة الإعدادات الافتراضية. إنجازاتك محفوظة.';});
 $('restart-journey').addEventListener('click',()=>{if(!(win||window).confirm('هل تريد إعادة بدء الرحلة؟ سيُحذف التقدم والنجوم والشهادة المحفوظة على هذا الجهاز. لا يمكن التراجع عن هذه الخطوة.'))return;try{localStorage.removeItem(PROGRESS_KEY);}catch{}try{(win||window).top.location.assign(siteUrl('index.html'));}catch{(win||window).location.assign(siteUrl('index.html'));}});
 sync();
}
window.addEventListener('storage',event=>{if(event.key===PREF_KEY){prefs=readPrefs();applyEverywhere();}});
window.addEventListener('message',event=>{if(event.data?.type==='technology-grade5:preferences-sync'&&event.data.preferences){prefs={...DEFAULTS,...event.data.preferences};applyEverywhere();}});
window.addEventListener('technology-grade5:preferences-change',()=>{prefs=readPrefs();applyEverywhere();});
applyEverywhere();
})();