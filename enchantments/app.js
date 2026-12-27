'use strict';
const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
const esc=v=>String(v??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const ic=(k,w=19)=>'<svg aria-hidden="true" width="'+w+'" height="'+w+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+({
mark:'<path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.6L5 21V4a1 1 0 0 1 1-1Z"/>',
search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
share:'<circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><circle cx="5" cy="12" r="3"/><path d="m7.6 10.4 7.6-4.1m-7.6 7.3 7.6 4.1"/>',
close:'<path d="m5 5 14 14M5 19 19 5"/>',filter:'<path d="M3 7h3m5 0h10M3 17h10m5 0h3"/><circle cx="8.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>',
grid:'<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>'
})[k]+'</svg>';
all('[data-icon]').forEach(s=>s.innerHTML=ic(s.dataset.icon,s.dataset.icon==='search'?22:19));
const img=(k,w=25)=>'<img src="'+icons[k]+'" alt="" width="'+w+'" height="'+w+'">';
const ids=Object.keys(spells), gearIds=Object.keys(gear), roman=['','I','II','III','IV','V'];
const categories=[
 ['전체 보기','enchanted_book',[]],['검과 도끼','diamond_sword',['sword','axe']],['창','diamond_spear',['spear']],['철퇴','mace',['mace']],['활','bow',['bow']],['쇠뇌','crossbow_standby',['crossbow']],['삼지창','trident',['trident']],['방어구','diamond_chestplate',gearIds.slice(7,12)],['채굴 도구','diamond_pickaxe',['pickaxe','axe','shovel','hoe','shears']],['낚시','fishing_rod',['fishing_rod']],['기타 장비','elytra',['elytra','shield',...gearIds.slice(19)]],['보물 마법','nether_star',[],s=>s.treasure],['저주','phantom_membrane',[],s=>s.curse]];
const into=(o,fn)=>Object.fromEntries(Object.keys(o).map(k=>[k,fn(k)]));
const methods={'':'획득 방법',table:'마법 부여대',trade:'사서 거래',rare:'특수 획득',book:'모루 필요'};
const sorts={'':'기본순',name:'이름순',level:'레벨순'};
const options=(o,v='')=>Object.entries(o).map(([k,n])=>'<option value="'+k+'" '+(v===k?'selected':'')+'>'+n+'</option>').join('');
const gearOptions=into(gear,k=>gear[k].n);
const aliases={helmet:'헬멧 모자',chestplate:'갑옷 상의 조끼',boots:'신발 장화',leggings:'바지 하의',sword:'칼',spear:'스피어',crossbow:'석궁',brush:'브러시',elytra:'날개',trident:'트라이던트',mace:'메이스',fishing_rod:'낚시'};
const spellAlias={mending:'멘딩',unbreaking:'내구',infinity:'인피니티',luck_of_the_sea:'낚시',sweeping_edge:'휩쓸기 공격',wind_burst:'불길한 금고',swift_sneak:'고대 도시',soul_speed:'피글린 보루 잔해',silk_touch:'실크 터치 섬손',lunge:'런지',feather_falling:'낙하 피해 감소',protection:'프로텍션'};
const clean=v=>v.toLowerCase().replace(/[\s_-]/g,'');
const searchIndex=into(spells,k=>{const s=spells[k];return [s.n,k,s.en,s.desc,s.detail,...s.mobs,spellAlias[k],s.curse?'저주':'',s.treasure?'보물':'',s.trade?'사서 거래':'',...s.g.flatMap(j=>[j,gear[j].n,aliases[j],...gear[j].names])].filter(Boolean).map(clean)});
const base=()=>({cat:0,item:'',method:'',sort:'',tab:'all',q:'',build:'sword',picks:[],spell:''});
let state=base(),saved=new Set(),timer;
const popup=$('#popup'),sheet=$('#sheet'),q=$('#q'),results=$('#results');
try{saved=new Set(JSON.parse(localStorage.getItem('mc-ench-2641')||'[]').filter(k=>ids.includes(k)))}catch{}
function restore(){
 const h=new URLSearchParams(location.hash.slice(1));state=base();
 const accept=(key,values)=>{if(values.includes(h.get(key)))state[key]=h.get(key)};
 accept('spell',ids);accept('item',gearIds);accept('method',Object.keys(methods));accept('sort',Object.keys(sorts));accept('tab',['guide','saved']);
 state.cat=categories[+h.get('cat')]?+h.get('cat'):0;state.q=(h.get('q')||'').slice(0,120);
 if(gearIds.includes(h.get('build'))){state.tab='build';state.build=h.get('build');
 for(const k of new Set((h.get('picks')||'').split(',')))if(ids.includes(k)&&spells[k].g.includes(state.build)&&!conflict(k))state.picks.push(k)}
 if(popup.open)popup.close();render();if(state.spell)detail(state.spell);
}
function sync(push=false){
 const h=new URLSearchParams();
 if(state.tab==='build'){h.set('build',state.build);if(state.picks.length)h.set('picks',state.picks.join(','))}
 else {if(state.tab!=='all')h.set('tab',state.tab);for(const k of ['cat','item','method','sort','q'])if(state[k])h.set(k,state[k])}
 if(state.spell)h.set('spell',state.spell);
 history[push?'pushState':'replaceState']({detail:push||!!(state.spell&&history.state?.detail)},'',location.pathname+location.search+(h.size?'#'+h:''));
}
function refresh(){sync();render()}
function jump(){if($('#main').getBoundingClientRect().top<0)$('#main').scrollIntoView({block:'start'})}
// Restrict both the displayed equipment and the method to the same matching items.
const gearWords=into(gear,j=>[gear[j].n,...gear[j].names,j,...(aliases[j]||'').split(' ')].map(clean).filter(Boolean));
function gearScope(){
 if(state.tab==='build')return [state.build];
 const group=categories[state.cat][2];
 const terms=state.q.trim().split(/\s+/).map(clean).filter(Boolean);
 const exact=gearIds.find(j=>gearWords[j].includes(terms.join('')));
 const named=exact?[exact]:gearIds.filter(j=>terms.some(t=>gearWords[j].includes(t)));
 return gearIds.filter(j=>(!group.length||group.includes(j))&&(!state.item||state.item===j)&&(!named.length||named.includes(j)));
}
function matchingGear(s,scope){
 return s.g.filter(j=>scope.includes(j)&&(state.method==='table'?s.table.includes(j):state.method==='book'?!s.table.includes(j):true))
}
function focusItem(){
 const scope=gearScope();
 return scope.length===1?scope[0]:''
}
function route(s,matched){
 if(s.curse)return '저주';
 if(s.treasure)return '보물 마법';
 const direct=matched.filter(j=>s.table.includes(j)).length;
 return !direct?'모루 필요':direct===matched.length?'부여대':'장비별 상이'
}
function badge(s,matched){
 const label=route(s,matched);
 return '<span class="badge '+(s.curse?'risk':s.treasure?'gold':label==='부여대'?'':'plain')+'">'+label+'</span>'
}
const level=s=>roman[s.lv.length];
function card(k,matched){
 const s=spells[k],specific=matched.length>10?'여러 장비':matched.length===5&&matched.includes('helmet')?'방어구':matched.length>3?gear[matched[0]].n+' 외 '+(matched.length-1)+'종':matched.map(j=>gear[j].n).join(' · ');
 return `<article class="card"><button class="openCard" data-detail="${k}" aria-label="${s.n} 상세 보기"><span class="line"><span class="thumb">${img(s.icon,46)}</span><span><strong class="ename">${s.n}</strong><span class="mini" lang="en">${s.en}</span></span></span>
 <span class="desc">${s.desc}</span><span class="meta"><span class="cal">최대 <b>${level(s)}</b></span><span class="cal">${specific}</span>${badge(s,matched)}</span></button>
 <button class="book" data-save="${k}" aria-pressed="${saved.has(k)}" aria-label="${s.n} 저장">${ic('mark',18)}</button></article>`
}
function render(){
 const {cat,item,tab,method,sort}=state,catData=categories[cat],list=['all','saved'].includes(tab);
 if(q.value!==state.q)q.value=state.q;$('kbd').hidden=!!state.q;$('#clearQ').hidden=!state.q;$('#nSaved').textContent=saved.size;
 all('[data-tab]').forEach(b=>b.classList.toggle('on',b.dataset.tab===tab));
 $('aside').hidden=$('.filters').hidden=!list;$('#main').classList.toggle('full',!list);$('#active').innerHTML='';
 if(tab==='guide'){ $('#title').textContent='마법 부여 가이드';results.innerHTML=guide();return }
 if(tab==='build'){buildView();return}
 $('#cats').innerHTML=categories.map(([n,i],j)=>(j===11?'<div class="divide"></div>':'')+`<button data-cat="${j}" class="${j===cat?'sel':''}" aria-pressed="${j===cat}">${img(i,26)}${n}</button>`).join('');
 const cats=$('#cats'),sel=$('#cats .sel');
 if(sel&&cats.scrollWidth>cats.clientWidth)cats.scrollLeft=state.cat?sel.offsetLeft-cats.offsetLeft-10:0;
 $('#item').innerHTML=options({'':'전체 장비',...gearOptions},item);$('#method').innerHTML=options(methods,method);$('#sort').innerHTML=options(sorts,sort);
 const words=state.q.trim().split(/\s+/).map(clean).filter(Boolean);
 const scope=gearScope(),target=scope.length===1?scope[0]:'';
 const matches=into(spells,k=>matchingGear(spells[k],scope));
 const show=ids.filter(k=>{
 const s=spells[k];
 return matches[k].length&&(tab!=='saved'||saved.has(k))&&(!catData[3]||catData[3](s))&&
 (method!=='trade'||s.trade)&&(method!=='rare'||!s.trade)&&
 (words.every(w=>searchIndex[k].some(v=>v.includes(w)))||searchIndex[k].some(v=>v.includes(words.join(''))))
 });
 if(sort==='name')show.sort((a,b)=>spells[a].n.localeCompare(spells[b].n,'ko'));
 if(sort==='level')show.sort((a,b)=>spells[b].lv.length-spells[a].lv.length);
 if(!sort&&words.length){const rank=k=>[spells[k].n,spells[k].en,k].some(x=>clean(x)===words.join(''))?0:1;show.sort((a,b)=>rank(a)-rank(b))}
 $('#title').innerHTML=(tab==='saved'?'저장함':item?gear[item].n:state.q?'검색 결과':catData[0])+'<small>'+show.length+'종</small>';
 if(item||cat||method||state.q||sort)$('#active').innerHTML=(target?'<button data-gear="'+target+'">'+gear[target].n+' 조합 보기 ›</button><span class="muted">'+esc(gear[target].names.join(' · '))+'</span>':'')+'<button class="reset" data-reset>필터 초기화</button>';
 results.innerHTML=show.length?'<div class="cards">'+show.map(k=>card(k,matches[k])).join('')+'</div>':`<div class="empty">${img('book',52)}<h3>${tab==='saved'&&!saved.size?'아직 저장한 마법이 없어요':'조건에 맞는 마법이 없어요'}</h3><p>${tab==='saved'&&!saved.size?'마법 카드의 책갈피를 눌러 이 기기에 저장하세요.':'검색어나 장비 조건을 바꿔 보세요.'}</p><button data-tab="all" class="primary">모든 마법 보기</button></div>`
}
function acquisition(k){
 const s=spells[k];
 return ({wind_burst:'시련의 회당에 있는 불길한 금고에서 돌풍 I 책을 찾을 수 있어요. 돌풍 I 책 4권을 두 권씩 합친 뒤, 돌풍 II 책 두 권을 다시 합치면 III이 돼요.',swift_sneak:'깊은 어둠 바이옴의 고대 도시 상자에서 마법책을 찾아보세요. 사서가 판매하지 않아요.',soul_speed:'피글린에게 금 주괴를 주고 물물교환하거나 보루 잔해의 상자를 확인하세요. 책이나 영혼 가속이 붙은 부츠를 얻을 수 있어요.'})[k]||(s.treasure?'사서와 마법책 거래, 낚시 보물, 일부 전리품 상자에서 얻을 수 있어요. 마법 부여대에서는 나오지 않아요.':'마법 부여대에서 책이나 아래의 해당 장비에 직접 붙일 수 있어요. 사서의 마법책 거래와 일부 전리품에서도 나와요.')
}
function dialog(title,body){
 sheet.innerHTML=`<div class="titleline"><h2 id="dialogTitle">${title}</h2><button class="close" aria-label="닫기" data-close>${ic('close',24)}</button></div>${body}<div role="status" id="modalStatus" hidden></div>`;
 if(!popup.open)popup.showModal();popup.scrollTop=0;$('.close').focus({preventScroll:true})
}
const gearButtons=arr=>'<div class="many">'+arr.map(j=>`<button data-gear="${j}">${img(gear[j].icon,22)}${gear[j].n}</button>`).join('')+'</div>';
function detail(k){
 const s=spells[k],other=s.g.filter(j=>!s.table.includes(j)),overlap=s.bad.filter(j=>spells[j].g.some(g=>s.g.includes(g))),books=s.bad.filter(j=>!overlap.includes(j));
 const conflictButtons=arr=>'<div class="next">'+arr.map(j=>`<button data-detail="${j}">${img(spells[j].icon,22)}${spells[j].n}</button>`).join('')+'</div>';
 const related=matchingGear(s,gearScope());
 const focusGear=related.length===1?related[0]:'';
 const directInfo=focusGear?gear[focusGear].n+' 기준 · '+(s.table.includes(focusGear)?'부여대 직접 적용 가능':'마법책과 모루 필요'):s.table.length&&other.length?'부여대 사용 여부는 장비에 따라 달라요.':s.table.length?'부여대 직접 적용 가능':'부여대 직접 적용 불가';
 const def=focusGear&&s.g.includes(focusGear)?focusGear:({mending:'pickaxe',unbreaking:'sword',fortune:'pickaxe',silk_touch:'pickaxe',efficiency:'pickaxe',thorns:'chestplate',protection:'chestplate'})[k]||s.g[0];
 dialog('마법 상세',`<div class="dhead"><span class="thumb">${img(s.icon,58)}</span><div><h3>${s.n} ${level(s)}</h3><small>${s.en} · ${s.curse?'저주':s.treasure?'보물 마법':'일반 마법'}</small></div></div>
 <div class="note"><strong>${s.desc}</strong><p>${s.detail}</p></div>
 <h4>레벨별 효과</h4><div class="inglist">${s.lv.map((v,i)=>'<div class="each"><strong>'+roman[i+1]+'</strong><span>'+v+'</span></div>').join('')}</div>
 ${s.mobs.length?'<h4>효과를 받는 몹</h4><p>'+s.mobs.join(' · ')+'</p>':''}
 <h4>획득 방법</h4><p><strong>${directInfo}</strong></p><p class="space">${acquisition(k)}</p><p class="muted space">사서 거래 ${s.trade?'가능':'불가'}</p>
 ${s.table.length?'<h4>마법 부여대에서 직접 적용</h4>'+gearButtons(s.table):''}
 ${other.length?'<h4>마법책과 모루로 적용'+(s.table.length?' · 부여대 불가':'')+'</h4>'+gearButtons(other):''}
 <p class="muted space">장비를 누르면 조합을 확인할 수 있어요. 최대 레벨 책 한 권의 기본 부여 비용은 ${Math.max(1,Math.floor(s.fee/2))*s.lv.length}레벨이에요. 이전 작업 비용은 별도예요.</p>
 <h4>함께 쓸 수 없는 마법</h4>${overlap.length?conflictButtons(overlap):'<p>같은 장비에서 충돌하는 마법이 없어요.</p>'}
 ${books.length?'<p class="muted space">적용 장비가 달라도 다음 마법과는 책끼리 합칠 수 없어요.</p>'+conflictButtons(books):''}
 <div class="dactions"><button data-save="${k}" aria-pressed="${saved.has(k)}">${ic('mark')}${saved.has(k)?'저장됨':'저장'}</button><button data-share>${ic('share')} 공유</button><button class="primary" data-gear="${def}">${gear[def].n} 조합 보기</button></div>`)
}
function conflict(k){return state.picks.find(j=>spells[k].bad.includes(j))}
function buildView(){
 const {build:g,picks}=state, d=gear[g],valid=ids.filter(k=>spells[k].g.includes(g)),available=valid.filter(k=>!spells[k].curse);
 $('#title').textContent='장비별 조합';
 results.innerHTML=`<div class="builder"><section class="setup"><label for="equipment">장비 선택</label><div class="choose">${img(d.icon,48)}<select id="equipment">${options(gearOptions,g)}</select></div>
 ${d.names.length>1?'<p class="muted">'+d.names.join(' · ')+'</p>':''}
 <h3>선택한 마법 <small>${picks.length}개</small></h3>
 <div class="many">${picks.map(k=>`<button data-toggle="${k}">${spells[k].n} ${level(spells[k])}${ic('close',15)}</button>`).join('')||'<span class="muted">목록에서 마법을 골라 보세요.</span>'}</div>
 <div class="dactions">${available.length?'<button data-recommend>추천 조합</button>':''}<button data-empty>비우기</button><button class="primary" data-share>${ic('share',17)} 조합 공유</button></div>
 <p class="muted space">최대 레벨 기준으로 호환 여부를 확인해요. 모루 작업 순서나 누적 비용은 계산하지 않아요.</p></section>
 <section class="choices"><h3>적용 가능한 마법 <small>${valid.length}종</small></h3><p class="muted">마법을 고르면 함께 쓸 수 없는 항목이 표시돼요.</p>
 ${valid.map(k=>{const s=spells[k],bad=conflict(k),on=picks.includes(k);return `<div class="choice ${on?'chosen':''}"><button data-toggle="${k}" ${bad?'disabled':''} aria-pressed="${on}"><span class="tick">${on?'✓':''}</span>${img(s.icon,32)}<span>${s.n} ${level(s)}<small class="${bad||s.curse?'red':''}">${bad?spells[bad].n+' 선택 중 · 동시 사용 불가':s.curse?'저주':s.table.includes(g)?'마법 부여대 · 모루':s.treasure?'보물 마법 · 모루':'마법책 · 모루'}</small></span></button><button data-detail="${k}" aria-label="${s.n} 상세 보기">상세 ›</button></div>`}).join('')}</section></div>`
}
function recommend(){
 state.picks=[];
 for(const k of ['protection','sharpness','density','fortune','depth_strider','loyalty','piercing','mending','unbreaking',...ids]){
 const s=spells[k];if(!s.g.includes(state.build)||state.picks.includes(k)||conflict(k)||s.curse||['thorns','knockback','punch','frost_walker','lunge'].includes(k))continue;
 state.picks.push(k)}
 refresh();notify('범용 생존 조합을 골랐어요. 원하는 마법으로 바꿔 보세요.')
}
function guide(){
 const data=[
 ['lapis_lazuli','부여대와 책장 배치','마법 부여대와 책장 사이를 한 칸 비우고, 같은 높이나 한 칸 위에 책장 15개를 놓으세요. 세 번째 선택지에 요구 레벨 30이 표시돼요.','30레벨을 모두 쓰지는 않아요. 세 번째 칸을 고르면 청금석 3개와 경험치 3레벨이 들어요. 마음에 드는 선택지가 없으면 다른 책이나 도구에 첫 번째 마법을 붙여 목록을 바꿔 보세요.'],
 ['enchanted_book','책과 장비 합치기','모루 왼쪽에 장비를, 오른쪽에 마법이 부여된 책을 놓으세요. 같은 종류의 장비끼리도 합칠 수 있어요. 같은 레벨의 같은 마법을 합치면 최대치까지 한 단계씩 올라가요.','예를 들어 효율 IV와 IV를 합치면 V가 돼요. III와 IV를 합치면 더 높은 IV가 남아요. 장비별 조합에서 마법 간 충돌을 먼저 확인하세요.'],
 ['experience_bottle','모루 비용 줄이기','일반 생존에서 합성 비용이 40레벨 이상이면 작업할 수 없어요. 한 장비에 책을 한 권씩 계속 붙이면 이전 작업 비용이 빠르게 늘어요.','이전에 비슷한 횟수로 작업한 책끼리 짝을 지어 합쳐 보세요. 모루에서 책의 좌우 순서를 바꾸면 비용이 달라질 수도 있어요. 확정 전에 표시되는 비용을 비교하세요.'],
 ['emerald','사서와 보물 마법','기본 사서 거래의 후보는 40종이에요. 수선과 차가운 걸음, 두 저주도 나올 수 있어요. 실험적인 주민 거래 변경을 켠 월드에서는 달라질 수 있어요.','영혼 가속은 피글린 물물교환과 보루 잔해, 신속한 잠행은 고대 도시 상자, 돌풍은 시련의 회당에 있는 불길한 금고에서 찾아보세요.'],
 ['iron_axe','숫돌과 저주','숫돌은 일반 마법과 수선 같은 보물 마법을 지우고 경험치를 일부 돌려줘요. 원하는 마법만 하나씩 골라서 지울 수는 없어요. 귀속 저주와 소실 저주는 남아요.','마법이 유지된 채 내구도만 회복하고 싶다면 수선이나 모루를 사용하세요.'],
 ['book','검색과 공유','도감에서 한국어 이름, 영어 이름, 장비, 효과로 찾아보세요. ‘장비별 상이’는 일부 장비에만 부여대를 쓸 수 있다는 뜻이에요. ‘도끼’와 ‘모루 필요’를 고르면 부여대에서 도끼에 직접 붙일 수 없는 마법만 보여요.','장비별 조합의 추천은 평소 생존 플레이를 위한 예시예요. 조합 공유로 현재 선택을 친구에게 보낼 수 있어요. 책갈피는 지금 쓰는 브라우저에만 저장돼요.']];
 return '<div class="guide">'+data.map(([i,t,a,b])=>`<section><h3>${img(i,34)}${t}</h3><p>${a}</p><p>${b}</p></section>`).join('')+'</div>'
}
function sources(){dialog('자료 출처와 이용 안내',`<div class="source"><p><b>Minecraft Java Edition 26.4.1</b><br>기본 생존 월드의 마법 43종을 수록했어요. 모드, 서버 플러그인, 추가 데이터 팩, 실험적 거래 설정과 베드락 에디션은 제외했어요.</p>
<p><a href="https://piston-meta.mojang.com/mc/game/version_manifest_v2.json" target="_blank" rel="noopener">Mojang 공식 버전 목록</a>에서 26.4.1 클라이언트를 확인하고 마법 정의, 장비·마법 태그, 사서 거래, 전리품 표와 한국어·영어 번역을 대조했어요. 92개 아이템을 적용 범위에 따라 26가지로 묶었어요.</p>
<p>레벨별 수치는 기본 조건 기준이에요. 마법 부여대 표시는 그 마법을 뽑을 수 있다는 뜻이에요. 모든 장비에서 최대 레벨이 바로 나온다는 뜻은 아니에요. 효과를 나타내는 대표 이미지는 게임 내 아이템 아이콘을 사용했어요.</p>
<p>게임과 아이템 이미지 © Mojang AB. 상단 일러스트는 이 도감을 위해 생성했어요. Minecraft 공식 사이트가 아니며 Mojang 및 Microsoft의 승인이나 후원을 받지 않았어요.</p><a href="https://www.minecraft.net/" target="_blank" rel="noopener">Minecraft 공식 사이트 ↗</a></div>`)}
function notify(text){
 const el=popup.open?$('#modalStatus'):$('#toast');clearTimeout(timer);$('#toast').hidden=true;el.textContent=text;el.hidden=false;timer=setTimeout(()=>el.hidden=true,2400)
}
async function share(){
 const url=new URL(location.href);let title='마법 부여 수첩';
 if(state.spell){const g=matchingGear(spells[state.spell],gearScope());url.hash=(g.length===1?'item='+g[0]+'&':'')+'spell='+state.spell;title+=' · '+spells[state.spell].n}
 else if(state.tab==='saved')url.hash='';
 else if(state.tab==='build')title+=' · '+gear[state.build].n+' 조합';
 if(navigator.share){try{await navigator.share({title,url:url.href});return}catch(e){if(e.name==='AbortError')return}}
 try{await navigator.clipboard.writeText(url.href);notify('링크를 복사했어요.')}catch{prompt('공유할 링크를 복사하세요.',url.href)}
}
function save(k){
 if(saved.has(k))saved.delete(k);else saved.add(k);
 let ok=true;try{localStorage.setItem('mc-ench-2641',JSON.stringify([...saved]))}catch{ok=false}
 if(state.tab==='saved')render();$('#nSaved').textContent=saved.size;
 all('[data-save="'+k+'"]').forEach(b=>{b.setAttribute('aria-pressed',saved.has(k));if(!b.classList.contains('book'))b.innerHTML=ic('mark')+(saved.has(k)?'저장됨':'저장')});
 notify(!ok?'이 탭에서만 저장할 수 있어요.':saved.has(k)?'저장함에 추가했어요.':'저장함에서 뺐어요.')
}
function closeDialog(){
 if(state.spell&&history.state?.detail){history.back();return}
 popup.close();state.spell='';sync()
}
function changeTab(tab,g){
 if(popup.open)popup.close();
 const build=g||focusItem()||state.item||state.build;
 state={...base(),tab,build,picks:build===state.build?state.picks:[]};refresh();jump()
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if('tab' in d)return changeTab(d.tab);
 if('cat' in d){state.cat=+d.cat;state.item='';refresh();jump();return}
 if('detail' in d){const push=!popup.open;state.spell=d.detail;sync(push);detail(d.detail);return}
 if('save' in d)return save(d.save);
 if('share' in d)return share();
 if('reset' in d)return changeTab(state.tab);
 if('gear' in d){const k=state.spell;changeTab('build',d.gear);if(k&&!state.picks.includes(k)){const blocked=conflict(k);if(blocked)notify(spells[blocked].n+' 선택을 해제하면 '+spells[k].n+' 추가가 가능해요.');else{state.picks.push(k);refresh()}}return}
 if('recommend' in d)return recommend();
 if('empty' in d){state.picks=[];refresh();return}
 if('toggle' in d){const k=d.toggle;if(conflict(k))return;
 state.picks=state.picks.includes(k)?state.picks.filter(x=>x!==k):[...state.picks,k];
 const y=b.getBoundingClientRect().top;refresh();const n=$('.choice [data-toggle="'+k+'"]');
 if(n&&b.closest('.choice')){window.scrollBy(0,n.getBoundingClientRect().top-y);n.focus({preventScroll:true})}return}
 if('close' in d)return closeDialog();
 if(b.id==='sources')sources();
 if(b.id==='up')scrollTo({top:0,behavior:'smooth'});
 if(b.id==='clearQ'){state.q='';refresh();q.focus()}
});
document.addEventListener('change',e=>{
 const {id,value}=e.target;if(id==='equipment')return changeTab('build',value);
 if(['item','sort','method'].includes(id)){state[id]=value;if(id==='item')state.cat=0;refresh()}
});
q.maxLength=120;q.addEventListener('input',()=>{if(['guide','build'].includes(state.tab))state.tab='all';state.q=q.value;refresh()});
document.addEventListener('keydown',e=>{if(popup.open)return;if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&document.activeElement!==q){e.preventDefault();q.focus()}if(e.key==='Enter'&&document.activeElement===q&&!e.isComposing){q.blur();$('#main').scrollIntoView()}});
popup.addEventListener('cancel',e=>{e.preventDefault();closeDialog()});popup.addEventListener('click',e=>{if(e.target===popup)closeDialog()});
addEventListener('popstate',restore);addEventListener('scroll',()=>$('#up').hidden=scrollY<650,{passive:true});restore();
