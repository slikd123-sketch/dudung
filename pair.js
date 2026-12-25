/* 부부 연동: 앱이 쓰는 저장소(window.claude.use('db'))와 같은 모양을 만들고, 연동 코드가 있으면 서버와 맞춰요.
   보내지 못한 변경(ob)은 휴대폰에 남겨 두었다가 인터넷이 되면 보내요. 코드가 없으면 이 기기에만 저장돼요. */
(()=>{const API='https://dudung-api.slikd123.workers.dev',LS={get:(k,d)=>{try{return JSON.parse(localStorage.getItem('dudung.'+k))??d}catch{return d}},set:(k,v)=>{try{localStorage.setItem('dudung.'+k,JSON.stringify(v))}catch{}}};
let ob=LS.get('ob',{}),rc=LS.get('rc',{}),code=LS.get('c',''),st=code?'wait':'off',at=0,busy=0,more=0,seq=Date.now(),L={},show=null;
/* 셔틀 자료: 공개 파일에는 없고, 코드가 맞을 때만 서버에서 받아 이 휴대폰에 남겨요 */
let bus=code?LS.get('bus',null):null,onBus=null;const noBus={d:'',b:[],r:[],h:[]},setBus=x=>{bus=x;x?LS.set('bus',x):localStorage.removeItem('dudung.bus');onBus?.(x?.v||noBus)};
const J=JSON.stringify,view=p=>p in ob?ob[p].v:rc[p]?.v??null,keep=()=>{LS.set('ob',ob);LS.set('rc',rc)};
const docs=c=>[...new Set([...Object.keys(rc),...Object.keys(ob)])].filter(p=>p.startsWith(c+'/')&&view(p)).map(p=>({id:p.slice(c.length+1),data:()=>JSON.parse(J(view(p)))}));
const emit=()=>{for(const c in L)for(const f of L[c])f({metadata:{fromCache:false},docs:docs(c)})};
/* 둘이 같은 단지를 고쳤을 때: 내가 바꾼 칸은 내 값, 나머지는 상대 값 */
const merge=(b,m,r)=>{if(!m||!r)return m;const o={...r};for(const k of new Set([...Object.keys(m),...Object.keys(r)])){if(b?J(m[k])!==J(b[k]):(m[k]||r[k]===undefined)){if(m[k]===undefined)delete o[k];else o[k]=m[k]}}return o};
const put=(p,v)=>{ob[p]={v,b:p in ob?ob[p].b:rc[p]?.v??null,n:++seq};keep();emit();if(code)sync()};
const call=(o={},p='/docs')=>{const a=new AbortController(),t=setTimeout(()=>a.abort(),12000);return fetch(API+p,{...o,signal:a.signal,cache:'no-store',headers:{'Content-Type':'application/json','X-Code':code}}).then(async r=>({s:r.status,j:await r.json().catch(()=>({}))})).finally(()=>clearTimeout(t))};
const bad=s=>{st=s===401?'code':s===429?'many':'net'};
async function pull(){const c=code,r=await call();if(c!==code)return 0;if(r.s!==200){bad(r.s);if(r.s===401&&bus)setBus(null);return 0}if((r.j.bus||'')!==(bus?.ver||'')){if(!r.j.bus)setBus(null);else{const y=await call({},'/bus');if(c!==code)return 0;if(y.s===200&&y.j.v?.b)setBus({ver:y.j.ver,v:y.j.v})}}const was=J([rc,ob]);for(const d of r.j.docs)if(!(rc[d.k]?.ver>d.ver))rc[d.k]={v:d.v,ver:d.ver};
 /* 처음 연결할 때: 직장·희망 지역은 이미 맞춰 둔 값이 먼저 */
 for(const p in ob)if(ob[p].l){if(p.startsWith('app/')&&rc[p]?.v)delete ob[p];else delete ob[p].l}
 if(J([rc,ob])!==was){keep();emit()}return 1}
async function push(){for(let i=0;i<60;i++){const p=Object.keys(ob)[0];if(!p)return 1;const o=ob[p],c=code,r=await call({method:'PUT',body:J({k:p,v:o.v,ver:rc[p]?.ver||0})});if(c!==code)return 0;
  if(r.s===200){rc[p]={v:o.v,ver:r.j.ver};if(ob[p]?.n===o.n)delete ob[p];else if(ob[p])ob[p].b=o.v}
  else if(r.s===409){const m=ob[p];rc[p]={v:r.j.v,ver:r.j.ver};ob[p]={v:merge(m.b,m.v,r.j.v),b:r.j.v,n:m.n};emit()}
  else if(r.s===400||r.s===413){delete ob[p];emit()}
  else{bad(r.s);keep();return 0}keep()}return 1}
async function sync(){if(!code||st==='code'||st==='many')return;if(busy){more=1;return}busy=1;try{do{more=0;if(await pull()&&await push()){st='on';at=Date.now()}else more=0}while(more)}catch{st='net'}busy=0;if(!code)st='off';paint()}
const T={off:['연결 안 됨','후보와 메모 함께 보기, 하이닉스 셔틀 표시'],wait:['연결 중',''],on:['연결됨','이 휴대폰 연결 완료, 같은 코드를 입력한 휴대폰끼리 후보와 메모 공유'],net:['인터넷 연결 확인','변경한 내용은 이 기기에 보관, 연결되면 자동 전송'],code:['코드 다름','대문자와 소문자를 확인한 뒤 다시 입력'],many:['잠시 후 다시 시도','코드를 여러 번 잘못 입력해 10분 동안 잠김']};
const row=()=>`<button class="row" id="duor" data-a="duo" style="margin:0 0 18px;border-top:1px solid var(--line)"><span><b>연결하기</b><small>${T[st][1]||T[st][0]}</small></span><span class="sub">${T[st][0]}</span></button>`;
const html=()=>`<div id="duo"><h1>연결하기</h1><p class="lead" role="status"><b>${T[st][0]}</b>${T[st][1]?'<br>'+T[st][1]:''}${st==='on'?`<br>${new Date(at).toLocaleTimeString('ko-KR',{hour:'numeric',minute:'2-digit'})} 확인`:''}</p>${code&&st!=='code'?'<button class="btn" data-duo="now">지금 맞추기</button><button class="btn g" data-duo="off" style="margin-top:8px">이 기기 연결 끊기</button>':`<form data-duof style="margin-top:20px"><label class="sub" for="duoc">연결 코드</label><input type="text" id="duoc" name="c" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="done" required style="margin-top:6px"><p class="sub" id="duoe" style="margin-top:8px">두 휴대폰에 같은 코드를 한 번씩 입력</p><button class="btn">연결</button></form>`}</div>`;
function paint(){const r=document.getElementById('duor');if(r)r.outerHTML=row();const d=document.getElementById('duo');if(d&&document.activeElement?.id!=='duoc')d.outerHTML=html()}
document.addEventListener('submit',e=>{if(!e.target.matches('[data-duof]'))return;e.preventDefault();const v=e.target.c.value.normalize('NFC').replace(/[\s\u200B-\u200D\uFEFF]/g,'');
 if(!/^[\x21-\x7E]{8,}$/.test(v)){document.getElementById('duoe').textContent='영문, 숫자, 기호로 8자 이상 입력';return}
 for(const p in ob)ob[p].l=1;rc={};keep();code=v;LS.set('c',v);st='wait';document.activeElement?.blur();paint();sync()});
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-duo]');if(!b)return;if(b.dataset.duo==='now'){st='wait';paint();sync()}
 else{const m={};for(const c of['app','fav'])for(const d of docs(c))m[c+'/'+d.id]={v:d.data(),b:null,n:++seq,l:1};ob=m;rc={};code='';st='off';LS.set('c','');keep();setBus(null);paint()}});
window.duo={bus:f=>{onBus=f;return Promise.resolve(bus?.v||noBus)},row,open:s=>s(html())};
window.claude={use:async n=>n==='db'?{doc:p=>({set:async v=>put(p,v),delete:async()=>put(p,null)}),collection:c=>({onSnapshot:f=>{(L[c]??=[]).push(f);setTimeout(()=>f({metadata:{fromCache:false},docs:docs(c)}),0)}})}:null};
if(!code)for(const p in ob)ob[p].l=1;
const on=()=>{if(document.visibilityState==='visible')sync()};document.addEventListener('visibilitychange',on);addEventListener('online',on);setInterval(on,20000);setTimeout(sync,200);
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
