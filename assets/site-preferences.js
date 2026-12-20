(() => {
'use strict';
const KEY='technology-grade5:preferences:v1';
const DEFAULTS={soundEnabled:true,volume:0.8,fontSize:'normal',highContrast:false,reduceMotion:false,large:false,reduce:false};
const clamp=(n,min,max)=>Math.min(max,Math.max(min,Number(n)));
function read(){try{const saved=JSON.parse(localStorage.getItem(KEY)||'{}')||{};const fontSize=['normal','large','xlarge'].includes(saved.fontSize)?saved.fontSize:(saved.large?'large':'normal');return {...DEFAULTS,...saved,fontSize,volume:clamp(saved.volume??0.8,0,1),soundEnabled:saved.soundEnabled!==false,highContrast:!!saved.highContrast,reduceMotion:!!(saved.reduceMotion??saved.reduce)};}catch{return {...DEFAULTS};}}
let prefs=read();const root=document.documentElement;const $=id=>document.getElementById(id);
const style=document.createElement('style');style.id='technology-grade5-accessibility-styles';
style.textContent=[
':root[data-font-size="large"]{font-size:18px!important}',
':root[data-font-size="xlarge"]{font-size:20px!important}',
':root[data-high-contrast] body{background:#fff!important;color:#111!important}',
':root[data-high-contrast] body :is(h1,h2,h3,h4,p,li,label,span,strong,small,summary,figcaption){color:#111!important}',
':root[data-high-contrast] body :is(section,article,header,footer,dialog,.card,.scene-card,.lesson,.unit-card,.preferences label){background:#fff!important;border-color:#111!important}',
':root[data-high-contrast] body a{color:#00008b!important;text-decoration:underline!important}',
':root[data-high-contrast] body button{background:#111!important;color:#fff!important;border:2px solid #111!important}',
':root[data-high-contrast] body :is(input,select,textarea){background:#fff!important;color:#111!important;border:2px solid #111!important}',
':root[data-high-contrast] body :is(.vr-pref-ic,.rf-avatar){background:#fff!important;color:#111!important;border:1px solid #111!important}',
':root[data-reduced],:root[data-reduced] *,:root[data-reduced] *::before,:root[data-reduced] *::after{scroll-behavior:auto!important;animation:none!important;transition:none!important}',
'#settings{max-height:min(86vh,720px);display:flex;flex-direction:column}',
'#settings .preferences{overflow-y:auto;overscroll-behavior:contain;max-height:calc(86vh - 170px);padding-inline:2px;scrollbar-width:thin}',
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
'@media(max-width:520px){#settings{max-height:88vh;padding:18px}#settings .preferences{max-height:calc(88vh - 160px)}#settings input[type="range"]{width:82px}#settings select{max-width:122px}}'
].join('\n');
(document.head||root).appendChild(style);
function applyRoot(target){target.setAttribute('data-font-size',prefs.fontSize);target.toggleAttribute('data-large',prefs.fontSize!=='normal');target.toggleAttribute('data-xlarge',prefs.fontSize==='xlarge');target.toggleAttribute('data-high-contrast',prefs.highContrast);target.toggleAttribute('data-reduced',prefs.reduceMotion);}
function applyAudio(doc){if(!doc)return;for(const media of doc.querySelectorAll('audio,video')){media.volume=prefs.volume;media.muted=!prefs.soundEnabled;}}
function applyFrame(frame){try{const doc=frame.contentDocument;if(!doc?.documentElement)return;applyRoot(doc.documentElement);applyAudio(doc);}catch{}}
function apply(){applyRoot(root);applyAudio(document);document.querySelectorAll('iframe').forEach(applyFrame);const sound=$('sound-enabled'),volume=$('volume-level'),font=$('font-size-level'),contrast=$('high-contrast'),motion=$('reduce-motion');if(sound)sound.checked=prefs.soundEnabled;if(volume){volume.value=String(Math.round(prefs.volume*100));const out=$('volume-value');if(out)out.textContent=volume.value+'%';}if(font)font.value=prefs.fontSize;if(contrast)contrast.checked=prefs.highContrast;if(motion)motion.checked=prefs.reduceMotion;}
function save(){prefs.large=prefs.fontSize!=='normal';prefs.reduce=prefs.reduceMotion;try{localStorage.setItem(KEY,JSON.stringify(prefs));}catch{}apply();}
function update(patch){prefs={...prefs,...patch};save();}
const sound=$('sound-enabled'),volume=$('volume-level'),font=$('font-size-level'),contrast=$('high-contrast'),motion=$('reduce-motion');
if(sound)sound.addEventListener('change',()=>update({soundEnabled:sound.checked}));
if(volume)volume.addEventListener('input',()=>{prefs.volume=clamp(volume.value,0,100)/100;const out=$('volume-value');if(out)out.textContent=volume.value+'%';applyAudio(document);document.querySelectorAll('iframe').forEach(applyFrame);try{localStorage.setItem(KEY,JSON.stringify(prefs));}catch{}});
if(font)font.addEventListener('change',()=>update({fontSize:font.value}));
if(contrast)contrast.addEventListener('change',()=>update({highContrast:contrast.checked}));
if(motion)motion.addEventListener('change',()=>update({reduceMotion:motion.checked}));
const restore=$('restore-defaults');if(restore)restore.addEventListener('click',()=>{prefs={...DEFAULTS};save();const note=$('settings-status');if(note)note.textContent='تمت استعادة إعدادات العرض والصوت الافتراضية. إنجازاتك محفوظة.';});
const restart=$('restart-journey');if(restart)restart.addEventListener('click',()=>{if(!window.confirm('هل تريد إعادة بدء الرحلة؟ سيؤدي ذلك إلى حذف التقدم والنجوم والشهادة المحفوظة على هذا الجهاز. لا يمكن التراجع عن هذه الخطوة.'))return;try{localStorage.removeItem('technology-grade5:achievements:v1');}catch{}try{window.top.location.reload();}catch{window.location.reload();}});
window.addEventListener('storage',event=>{if(event.key===KEY){prefs=read();apply();}});
const observer=new MutationObserver(records=>{for(const record of records)for(const node of record.addedNodes)if(node.nodeType===1){if(node.matches?.('iframe')){node.addEventListener('load',()=>applyFrame(node));applyFrame(node);}node.querySelectorAll?.('iframe').forEach(frame=>{frame.addEventListener('load',()=>applyFrame(frame));applyFrame(frame);});}});
observer.observe(document.documentElement,{childList:true,subtree:true});
document.querySelectorAll('iframe').forEach(frame=>{frame.addEventListener('load',()=>applyFrame(frame));applyFrame(frame);});
apply();
})();