'use strict';
const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
const esc=v=>String(v??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const ic=(k,w=19)=>k==='search'?'<img src="'+FD_ICONS.search+'" width="'+w+'" alt="">':'<svg aria-hidden="true" width="'+w+'" height="'+w+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+({
mark:'<path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.6L5 21V4a1 1 0 0 1 1-1Z"/>',
share:'<circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><circle cx="5" cy="12" r="3"/><path d="m7.6 10.4 7.6-4.1m-7.6 7.3 7.6 4.1"/>',
close:'<path d="m5 5 14 14M5 19 19 5"/>',filter:'<path d="M3 7h3m5 0h10M3 17h10m5 0h3"/><circle cx="8.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>',
grid:'<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>'
})[k]+'</svg>';
all('[data-icon]').forEach(s=>s.innerHTML=ic(s.dataset.icon,s.dataset.icon==='search'?22:19));
const img=(k,w=25)=>'<img src="'+FD_ICONS[k]+'" alt="" width="'+w+'" height="'+w+'">';
const groups=['작물과 씨앗','기본 가공','소·돼지고기','닭·양·생선','밥과 초밥','수프와 스튜','면과 만두','빵과 간편식','샐러드와 접시','잔치 요리','파이와 케이크','음료와 간식','기본 수프·먹이','야생 작물','재료 보관','조리 도구'];
const catOrder=[4,5,6,7,8,9,10,11,12,0,1,2,3,13,14,15],catImg=['tomato','wheat_dough','ham','salmon_slice','fried_rice','beef_stew','pasta_with_meatballs','hamburger','mixed_salad','roast_chicken_block','apple_pie','apple_cider','dog_food','wild_onions','tomato_crate','cooking_pot'];
const lead=['fried_rice','beef_stew','pasta_with_meatballs','hamburger','mixed_salad','salmon_roll','roast_chicken_block','apple_pie','hot_cocoa'];
const {items,labels,alias}=DB, byId=new Map(items.map(i=>[i.id,i]));
const order=i=>lead.includes(i.id)?lead.indexOf(i.id):50+catOrder.indexOf(i.g);
const dishes=[...items].sort((a,b)=>order(a)-order(b));
const index=new Map();
for(const i of dishes){for(const k of i.keys){if(!index.has(k))index.set(k,[]);index.get(k).push(i)}}
const norm=s=>String(s||'').toLowerCase().replace(/[\s._·-]+/g,'').replaceAll('계란','달걀').replaceAll('야채','채소').replaceAll('신속','속도증가').replaceAll('모둠','모듬').replaceAll('쇠고기','소고기');
const keywords={mutton_wrap:'양고기 랩',noodle_soup:'국수 라멘',apple_cider:'사과 사이다',vegetable_noodles:'야채 국수',kelp_roll:'다시마 롤',rice_roll_medley_block:'모둠 초밥',melon_popsicle:'아이스바 아이스크림',tomato_sauce:'토마토소스',dog_food:'강아지 사료',horse_feed:'당나귀 노새 라마',melon_juice:'하트 체력 회복',cabbage_rolls:'양배추 롤',cake:'케익',sweet_berry_cheesecake:'치즈케익'};
function lookup(i){return [i.n,i.id,i.en,i.keywords,keywords[i.id],i.eff,i.desc,i.tool,i.bowl,groups[i.g],...i.keys.flatMap(k=>[labels[k],alias[k],k]),...i.extra.flatMap(e=>e[2].map(r=>labels[r[0]]))].map(norm)}
for(const i of items)i.search=lookup(i);
const effects=['배부름','배부름 5분','배부름 3분','배부름 1분','배부름 30초','재생','체력 회복','속도 증가','흡수','발광','효과 제거','불 끄기','점프 강화','힘','저항','허기','멀미','0.8초 섭취','효과 없음'];
const methods=['제작대 전체','정형','비정형','냄비','도마','굽기','훈연기','재배','채집','수확','사냥'];
const sorts=['이름순','음식 높은 순','포화도 높은 순','배부름 긴 순'];
const select=(id,title,ls)=>$(id).innerHTML='<option value="">'+title+'</option>'+ls.map(x=>'<option>'+x+'</option>').join('');
select('#effect','모든 효과',effects);select('#method','조리법',methods);select('#sort','기본순',sorts);
let saved=new Set();try{saved=new Set(JSON.parse(localStorage.getItem('fdkr-saved-v1')||'[]').filter(k=>byId.has(k)))}catch{}
let state={},activeDialog='',noticeTimer;
const popup=$('#popup'),sheet=$('#sheet');
function read(){
 const p=new URLSearchParams(location.hash.slice(1)),data={};
 for(const [k,v] of Object.entries({view:['recipes','full'],cat:groups.map((_,j)=>String(j)),ing:[...index.keys()],method:methods,fx:effects,sort:sorts,tab:['ingredients','guide','saved'],item:[...byId.keys()]}))data[k]=v.includes(p.get(k))?p.get(k):'';
 // Support existing shared recipe links after renaming the crafting filters.
 if(p.get('method')==='조합')data.method='제작대 전체';
 if(p.get('method')==='배치 조합')data.method='정형';
 if(!p.has('view'))data.view='recipes';
 data.q=p.get('q')||'';return data;
}
function write(push=false){
 const p=new URLSearchParams();for(const k of ['view','tab','cat','ing','fx','method','sort','q','item'])if(state[k])p.set(k,state[k]);
 const hash=p.toString().replaceAll('+','%20');const url=location.pathname+location.search+(hash?'#'+hash:'');
 try{history[push?'pushState':'replaceState']({fd:true},'',url)}catch{location.hash=hash}
}
function update(delta,reset=false,scroll=false){
 state={...(reset?{view:state.view}:state),...delta,item:''};write();dismiss();render();
 if(scroll)toList();
}
function toList(){const y=$('#main').getBoundingClientRect().top+scrollY-16;window.scrollTo(0,Math.max(0,y))}
function info(msg){
 const n=popup.open?$('#modalStatus'):$('#toast');if(!n)return;
 $('#toast').hidden=true;n.hidden=false;n.textContent=msg;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>{n.hidden=true},2500)
}
function bookmark(k){saved.has(k)?saved.delete(k):saved.add(k);let ok=true;try{localStorage.setItem('fdkr-saved-v1',JSON.stringify([...saved]))}catch{ok=false}
 const y=sheet.parentElement.scrollTop;render();if(state.item){detail(byId.get(state.item));popup.scrollTop=y}
 info(ok?(saved.has(k)?'이 브라우저의 저장함에 담았어요.':'저장함에서 뺐어요.'):'이 브라우저에서는 탭을 닫으면 저장 내역이 사라져요.')}
async function share(){
 const u=new URL(location.href);const p=new URLSearchParams(u.hash.slice(1));if(state.item){u.hash='item='+state.item}else if(state.tab==='saved'){p.delete('tab');u.hash=p.toString()}const url=u.href;
 try{await navigator.clipboard.writeText(url);info(state.item?'요리 링크를 복사했어요.':'현재 화면의 링크를 복사했어요.')}
 catch{window.prompt('이 링크를 복사해서 공유하세요.',url)}
}
const metricShapes={
 food:'M8 1h5v1h2v6h-1v2h-2v1H8v-1H6V8H5V5h1V3h2z M8 4h3V3H8z M7 5h1v2H7z M5 9h1v1h1v1H6v1H5v3H2v-1H1v-3h3v-1h1z',
 saturation:'M7 1h2v2h2v2h2v2h1v5h-1v2h-2v1H5v-1H3v-2H2V7h1V5h2V3h2z M4 8h2v3h2v2H5v-1H4z',
 nourishment:'M3 1h1v2H3zM7 0h1v3H7zM11 1h1v2h-1zM2 4h11v1h1v1h1v4h-1v2h-2v2H4v-2H2v-2H1V6h1z M3 6v2h10V6zM5 10v2h2v-2z'
};
function metric(key){
 return '<svg class="metric '+key+'" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor" fill-rule="evenodd" shape-rendering="crispEdges"><path d="'+metricShapes[key]+'"/></svg>';
}
const cal=(i,long=false)=>i.stats?'<span class="cal" title="음식 점수">'+metric('food')+'<span>'+(long?'음식 ':'')+'<b>'+i.stats[0]+'</b></span></span><span class="cal" title="포화도">'+metric('saturation')+'<span>'+(long?'포화도 ':'')+'<b>'+i.stats[1]+'</b></span></span>':'';
function badge(i,long=false){
 const f=i.eff;if(!f)return '';
 const risk=f.includes('30%');const cls=risk?'risk':f.includes('배부름')?'gold':f.endsWith('초 섭취')?'plain':'';
 const short={milk_bottle:'효과 1개 제거',hot_cocoa:'해로운 효과 제거',chicken_cuts:'허기 확률 30%',wheat_dough:'허기 확률 30%',raw_pasta:'허기 확률 30%',nether_salad:'멀미 확률 30%',dog_food:'늑대 강화 5분',horse_feed:'말 강화 5분',rabbit_stew:'배부름 5분 외 1개',melon_popsicle:'불 끄기'};
 const icon=[['배부름','nourishment'],['허기','hunger'],['멀미','nausea'],['재생','regeneration'],['발광','glowing'],['흡수','absorption'],['즉시 체력','instant_health'],['속도 증가','speed']].find(([word])=>f.startsWith(word)||f.startsWith('30% 확률로 '+word));
 return '<span class="badge '+cls+'">'+(icon?.[1]==='nourishment'?metric('nourishment'):icon?img(icon[1],18):'')+(long?f:short[i.id]||f)+'</span>';
}
// A crafting grid encodes position only for shaped recipes. Pot containers
// occupy a separate slot. Quantities refer to the item in the output slot.
const vessel={그릇:'bowl',유리병:'glass_bottle',호박:'pumpkin'};
function mainRecipe(i){
 if(i.g===13)return i.extra[0];
 if(i.id==='ham')return ['사냥',[],[[i.id,1]]];
 const count=i.id==='pumpkin_pie'?2:Number(i.qty.match(/^×(\d+)/)?.[1]||1);
 const result=[[i.id,count]];
 if(['chicken_cuts','cod_slice','salmon_slice'].includes(i.id))result.push(['bone_meal',1]);
 return [i.id==='rice'?'조합':i.tool.split(' → ')[0],i.inputs,result,i.pattern,i.bowl,i.sequence];
}
function matchesTool(m,f){
 if(!f)return true;
 if(f==='제작대 전체')return m.includes('조합');
 if(f==='정형')return m.includes('조합')&&m!=='조합';
 if(f==='비정형')return m==='조합';
 return m.includes(f)||(m==='굽기'&&f==='훈연기')
}
function usesIngredient([,req,,,bowl],ing){
 return !ing||vessel[bowl]===ing||req.some(x=>x[2].includes(ing));
}
function selectRecipe(i){
 const main=mainRecipe(i);
 if(i.g===13)return main;
 const uses=r=>usesIngredient(r,state.ing);
 const matches=([m])=>matchesTool(m,state.method);
 const options=[main,...i.extra];
 return options.find(r=>uses(r)&&matches(r))||options.find(matches)||options.find(uses)||main;
}
function recipeName([method]){
 if(method==='조합')return '제작대 · 비정형';
 if(method==='2×2 조합')return '제작대 · 정형';
 if(method.startsWith('배치'))return '제작대 · 정형';
 return method;
}
// Theme the displayed recipe, including alternate cuts and reverse crafts.
function station([method]){
 if(method.includes('조합'))return 'craft';
 if(method.startsWith('냄비'))return 'pot';
 if(method==='도마')return 'cut';
 if(method==='굽기'||method.startsWith('훈연기'))return 'heat';
 return 'field';
}
const stationMarks={
 craft:'M1 1h14v14H1z M3 3v2h2V3z M7 3v2h2V3z M11 3v2h2V3z M3 7v2h2V7z M7 7v2h2V7z M11 7v2h2V7z M3 11v2h2v-2z M7 11v2h2v-2z M11 11v2h2v-2z',
 pot:'M6 1h4v2h3v1h1v1H2V4h1V3h3z M0 7h2V6h12v1h2v2h-2v4h-1v1H3v-1H2V9H0z M4 8v4h1V8z',
 cut:'M1 7h1V6h1V5h1V4h1V3h1V2h4v2H9v1H8v1H7v1H6v1H5v1H4v1H3V9H2V8H1z M10 1h1V0h3v2h-1v1h-1v1h-2z M1 11h11v1h3v2h-3v1H1z',
 heat:'M6 0h2v1h2v2h1v2h1v2h1V5h1v2h1v5h-1v2h-2v1H9v-2h1v-3H9V8H8v2H7v1H6v3h1v1H4v-1H2v-2H1V8h1V6h1V4h1v3h1V5h1z',
 hunt:'M1 4h2V2h2V1h7v3H6v1H5v1H4v1H3v5H1z M14 1h1v4h-1v1h-1v1h-1v1h-1v1H9v2H7v2H5v2H3v-2h1v-2h2V9h2V7h2V5h2V3h2z',
 field:'M1 3h4v1h2v2h1V4h1V3h1V2h5v4h-1v1h-1v1H9v4h4v2H3v-2h4V9H4V8H2V7H1z'
};
function emblem(r){
 const t=station(r),m=r[0];
 const label=t==='craft'?'제작대':t==='pot'?'냄비':t==='cut'?'도마':t==='heat'?(m.startsWith('훈연기')?'훈연기':'화로'):m;
 const mark=stationMarks[m==='사냥'?'hunt':t];
 const svg='<svg class="shape" width="20" height="20" viewBox="0 0 16 16" fill="currentColor" fill-rule="evenodd" shape-rendering="crispEdges" aria-hidden="true"><path d="'+mark+'"/></svg>';
 return '<span class="tool-art" role="img" aria-label="'+label+'" title="'+label+'">'+svg+'</span>';
}
function stationLabel(r){
 return '<span class="station-label">'+recipeName(r).replace('냄비 ','냄비 · ').replace('훈연기 ','훈연기 · ')+'</span>';
}
function choice(keys){
 if(keys.includes(state.ing))return state.ing;
 const q=norm(state.q);
 return (q&&keys.find(k=>[labels[k],alias[k],k].some(a=>norm(a)===q)))||keys[0];
}
function recipeSlot(key,n=1,choices=[],cls=''){
 const input=!!key&&choices.length>0;
 const label=key?labels[key]:'빈 칸';
 const content=(key?img(key,32):'')+(n>1?'<b>'+n+'</b>':'');
 const attrs='class="mc-slot '+cls+'" data-key="'+(key||'')+'"';
 if(!input)return '<span '+attrs+' title="'+esc(label)+'">'+content+'</span>';
 return '<button type="button" '+attrs+' data-options="'+choices.join(' ')+'" aria-haspopup="dialog" aria-label="'+esc(label)+' 준비하기" title="'+esc(label)+'">'+content+'</button>';
}
// Replace only the sprite. Avoid rebuilding the grid or interrupting a tap.
const prep=$('#prep');
const cycleRate=2000;
let cycleClock=0,heldSlot=null;
function cycleSlots(){
 if(document.hidden)return;
 const scope=prep.open?prep:popup.open?sheet:$('#results');
 for(const slot of scope.querySelectorAll('button[data-options*=" "]')){
  if(slot===heldSlot||slot.matches(':focus-visible,:active')||slot.closest('details:not([open])'))continue;
  const keys=slot.dataset.options.split(' ');
  const key=keys[(keys.indexOf(slot.dataset.key)+1)%keys.length];
  slot.dataset.key=key;
  slot.querySelector('img').src=FD_ICONS[key];
  slot.title=labels[key];
  slot.setAttribute('aria-label',labels[key]+' 준비하기');
 }
}
function restartCycle(){
 clearInterval(cycleClock);
 cycleClock=setInterval(cycleSlots,cycleRate);
}
document.addEventListener('pointerdown',e=>{heldSlot=e.target.closest('button[data-options]')},true);
for(const event of ['pointercancel','pointerup'])document.addEventListener(event,()=>{heldSlot=null},true);
document.addEventListener('visibilitychange',restartCycle);
function diagram([method,req,out,pattern=[],bowl='',sequence]){
 const pot=method.startsWith('냄비'),grid=method.includes('조합')||pot;
 // Preserve the recipe book's order even when equivalent inputs are grouped in the ingredient list.
 const cells=sequence?sequence.map(j=>req[j][2]):req.flatMap(([,n,keys])=>Array(n).fill(keys));
 let left='';
 if(grid){
  const slots=Array.from({length:pot?6:9},(_,j)=>{
   const row=Math.floor(j/3), col=j%3;
   if(pattern.length){
    const key=pattern[row-(pattern.length===1?1:0)]?.[col-(pattern[0].length===1?1:0)];
    return key?cells.find(keys=>keys[0]===key)||[key]:[];
   }
   if(method==='2×2 조합')return col<2&&row<2?cells[row*2+col]:[];
   return cells[j]||[];
  });
  left='<span class="mc-grid">'+slots.map(keys=>recipeSlot(choice(keys),1,keys)).join('')+'</span>';
 }else if(!req.length){
  left='<span class="mc-hunt"><button data-key="iron_knife" data-options="iron_knife" aria-label="철 식칼 준비하기" aria-haspopup="dialog">'+img('iron_knife',28)+'</button>돼지·호글린</span>';
 }else{
  left=recipeSlot(choice(cells[0]),1,cells[0],'mc-big');
 }
 const arrow='<span class="mc-arrow" aria-hidden="true"></span>';
 const result=out.map(([key,n])=>recipeSlot(key,n,[],'mc-big')).join('<span class="mc-plus">+</span>');
 const container=bowl?'<span class="mc-container">'+recipeSlot(vessel[bowl],1,[vessel[bowl]])+'<span>'+bowl+'</span></span>':'';
 const summary=req.map(([name,n])=>name+(n>1?' ×'+n:'')).join(', ')+(bowl?' / 용기 '+bowl:'')+' → '+out.map(([k,n])=>labels[k]+' '+n+'개').join(', ');
 return '<span class="mc-board" role="group" aria-label="'+esc(summary)+'"><span class="mc-flow">'+left+arrow+'<span class="mc-out">'+result+'</span></span>'+container+'</span>';
}
function recipeText(i,r){
 if(!i.extra.includes(r)||i.g===13)return i.desc;
 return r[1].map(([name,n])=>name+(n>1?' ×'+n:'')).join(' + ')+' → '+r[2].map(([k,n])=>labels[k]+(n>1?' ×'+n:'')).join(' + ');
}
function card(i){
 const r=selectRecipe(i);
 const note=i.g===9?'한 그릇':i.g===10?'한 조각':'';
 return '<article class="card" data-station="'+station(r)+'"><div class="openCard" data-open="'+i.id+'">'+
 '<span class="line">'+emblem(r)+'<h3><button class="dish-open" aria-label="'+i.n+' 상세 보기">'+i.n+'</button></h3></span>'+
 diagram(r)+'<span class="desc">'+recipeText(i,r)+'</span><span class="meta">'+
 (note?'<span class="mini">'+note+'</span>':'')+cal(i,true)+badge(i)+(!i.stats&&!i.eff?'<span class="mini">'+groups[i.g]+'</span>':'')+
 '</span></div><button class="book" data-save="'+i.id+'" aria-label="'+i.n+' 저장" aria-pressed="'+saved.has(i.id)+'">'+ic('mark',20)+'</button></article>';
}
function matchEffect(i,f){
 if(!f)return true;if(f==='효과 없음')return i.stats&&(!i.eff||/^[02]\.\d초 섭취$/.test(i.eff));
 if(f==='체력 회복')return i.eff.includes('회복')||['dog_food','horse_feed'].includes(i.id);
 if(f==='효과 제거')return i.eff.includes('제거');return i.eff.includes(f)
}
function matchMethod(i,m,ing){
 if(!m||(i.g===13&&m==='채집'))return true;
 const recipes=[mainRecipe(i),...i.extra];
 return recipes.some(r=>matchesTool(r[0],m)&&usesIngredient(r,ing));
}
function minutes(i){const z=i.eff.match(/배부름 (\d+)(분|초)/);return z?+z[1]*(z[2]==='분'?60:1):0}
function filter(s){
 const q=norm(s.q);
 const r=dishes.filter(i=>(!q||i.search.some(t=>t.includes(q)))&&(!s.ing||i.keys.includes(s.ing))&&(!s.cat||i.g===+s.cat)&&matchMethod(i,s.method,s.ing)&&matchEffect(i,s.fx)&&(s.tab!=='saved'||saved.has(i.id)));
 if(s.sort===sorts[0])r.sort((a,b)=>a.n.localeCompare(b.n,'ko'));
 if([sorts[1],sorts[2]].includes(s.sort)){const idx=sorts.indexOf(s.sort)-1;r.sort((a,b)=>(b.stats?.[idx]??-1)-(a.stats?.[idx]??-1))}
 if(s.sort===sorts[3])r.sort((a,b)=>minutes(b)-minutes(a));
 return r
}
function ingredients(query){
 const q=norm(query);const ks=Array.from(index.keys()).filter(k=>[k,labels[k],alias[k]].some(t=>norm(t).includes(q))).sort((a,b)=>index.get(b).length-index.get(a).length||labels[a].localeCompare(labels[b],'ko'));
 return ks.length?ks.map(k=>'<button class="ibox" data-ing="'+k+'">'+img(k,30)+labels[k]+'<small>'+index.get(k).length+'</small></button>').join(''):'일치하는 재료가 없어요.'
}
function render(){
 restartCycle();
 const s=state,tab=s.tab||'all',special=tab==='guide'||tab==='ingredients';
 $('#q').value=s.q||'';$('#q').placeholder=tab==='ingredients'?'재료 이름을 검색해 보세요':'요리, 재료, 효과를 검색해 보세요';
 $('#clearQ').hidden=!s.q;$('kbd').hidden=!!s.q;$('#nSaved').textContent=saved.size;
 all('[data-tab]').forEach(a=>a.classList.toggle('on',a.dataset.tab===tab));
 $('aside').hidden=special;$('#main').classList.toggle('full',special);$('.filters').hidden=special;
 $('#views').hidden=special;
 $('#results').classList.toggle('compact',s.view==='recipes');
 all('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===(s.view==='recipes'?'recipes':''))));
 $('#method').value=s.method||'';$('#sort').value=s.sort||'';$('#effect').value=s.fx||'';
 $('#active').innerHTML='';const res=$('#results');const heading=$('#title');
 if(tab==='guide'){heading.textContent='조리 가이드';res.innerHTML=guide();return}
 if(tab==='ingredients'){heading.textContent='재료 찾기';res.innerHTML='<p class="info">재료를 누르면 해당 재료를 쓸 수 있는 항목이 열려요. 숫자는 대체 재료로 쓰는 경우를 포함해요.</p><div class="ingredients">'+ingredients(s.q)+'</div>';return}
 const opts=[['q',s.q],['ing',labels[s.ing]],['fx',s.fx],['method',s.method]].filter(a=>a[1]);
 $('#active').innerHTML=opts.map(([k,v])=>'<button data-remove="'+k+'">'+esc(v)+ic('close',15)+'</button>').join('')+(opts.length||s.sort?'<button class="reset" data-reset>필터 초기화</button>':'');
 const r=filter(s);
 heading.innerHTML=(tab==='saved'?'저장함':s.cat?groups[+s.cat]:opts.length?'검색 결과':'전체 보기')+'<small>'+r.length+'개</small>';
 if(!$('#cats').childElementCount)$('#cats').innerHTML='<button class="'+(!s.cat?'sel':'')+'" data-cat="">'+ic('grid',22)+'전체 보기</button>'+catOrder.map(j=>([0,13].includes(j)?'<div class="divide"></div>':'')+'<button class="'+(s.cat===String(j)?'sel':'')+'" data-cat="'+j+'">'+img(catImg[j],24)+groups[j]+'</button>').join('');
 all('#cats button').forEach(el=>{
  const on=el.dataset.cat===(s.cat||'');
  el.classList.toggle('sel',on);el.setAttribute('aria-pressed',String(on));
 });
 const empty=tab==='saved'&&!saved.size;
 res.innerHTML=(tab==='saved'&&saved.size?'<p class="info">저장한 항목은 이 브라우저에만 남아요. 친구에게는 개별 요리 링크를 공유하세요.</p>':'')+(r.length?'<div class="cards">'+r.map(card).join('')+'</div>':'<div class="empty">'+img('cooking_pot',58)+'<h3>'+(empty?'저장한 항목이 없어요':'조건에 맞는 항목이 없어요')+'</h3><p>'+(empty?'카드의 책갈피를 눌러 자주 쓰는 요리를 모아 두세요.':'검색어나 재료, 효과 조건을 줄여 보세요.')+'</p><button class="primary" data-tab="all">전체 도감 보기</button></div>');
}
function guide(){
 const parts=[
 ['cooking_pot','냄비와 용기','열원 위에 조리용 냄비를 놓아요. 난로와 불붙은 모닥불, 마그마 블록 등을 쓸 수 있어요.','재료는 한 칸에 한 종류씩 넣어요. 양파 2개가 필요하면 한 칸에 쌓지 말고 두 칸에 나눠 넣으세요. 그릇·유리병·호박은 용기 칸에 따로 넣어요.'],
 ['kelp_roll','조합표 읽는 법','왼쪽에 재료를 놓으면 오른쪽의 완성품이 나와요. 오른쪽 아래 숫자는 완성 수량이에요. 숫자가 없으면 1개예요.','제작대 그림은 게임 레시피 북의 순서를 따라요. 정형은 재료의 모양을 맞추고, 비정형은 원하는 칸에 재료를 하나씩 놓으세요. 냄비는 재료 여섯 칸과 용기 칸이 따로 있어요.','재료 칸을 누르면 준비법과 대체 재료를 볼 수 있어요. 여러 재료를 쓸 수 있는 칸은 2초마다 바뀌어요. 요리 이름이나 완성품을 누르면 상세 정보가 열려요.'],
 ['iron_knife','도마와 제작대','재료를 도마에 놓고 식칼을 들고 우클릭해요. 손질하면 살점 외에 뼈나 뼛가루가 나오는 경우도 있어요.','비정형 조합은 순서가 자유로워요. 정형 조합은 각 항목에 있는 제작대 그림을 따르세요. 제작대의 그릇은 다른 재료와 같이 올려요.'],
 ['fried_rice','음식과 포화도','음식 2점은 허기 막대 한 칸이에요. 최대 20점까지 차요. 포화도는 음식 점수보다 먼저 줄어드는 숨은 수치예요. 실제 저장되는 포화도는 현재 음식 점수를 넘지 못해요.','도감에는 한 개·한 조각·한 그릇당 기본 수치를 적었어요. 조합표에는 필요한 개수만큼 같은 재료가 반복돼요.'],
 ['nourishment','배부름','달리기와 점프 등으로 인한 허기 소모를 억제해요. 배가 가득 차도 먹을 수 있어요. 자연 회복이 켜져 있고 체력이 부족하며 음식이 18점 이상이면 회복 중에는 소모가 생길 수 있어요.','이 배포본에서는 수프와 스튜도 배부름을 줘요. 예전 버전의 편안함 효과는 기본 요리에 붙지 않아요.'],
 ['cabbage_leaf','재료 바꾸기','양배추류는 양배추 한 통이나 잎 한 장이에요. 채소류는 당근·황금 당근·감자·비트·양파·토마토가 해당돼요. 우유류에는 우유 병과 우유 양동이를 쓸 수 있어요.','버섯은 갈색·빨간색·선반 버섯, 달걀은 일반·파란색·갈색 중에서 골라요. 특정 종류만 허용하는 요리는 상세 화면에 그 종류만 표시해요.'],
 ['salmon_slice','고기와 생선','생선류에는 생대구와 생연어, 그 살점이 들어가요. 고기류에는 소·돼지·닭·양·토끼가 포함돼요. 익힘 상태를 맞춰 주세요.','다진 소고기는 구우면 패티가 돼요. 생베이컨과 구운 베이컨은 다른 재료예요. 햄은 돼지고기 대신 넣을 수 없어요.'],
 ['roast_chicken_block','한 상 차리기','잔치 요리는 완성품을 설치한 후 빈 그릇으로 우클릭해 네 번 덜어 먹어요. 모듬 초밥은 빈손으로 8개를 하나씩 꺼내요.','파이는 네 조각, 케이크는 일곱 조각으로 나눌 수 있어요. 김밥은 한 줄을 도마에서 세 조각으로 나눠 먹으면 총 음식 점수가 12에서 18로 늘어요.'],
 ['hot_cocoa','특수 효과','재생은 일정 시간 체력을 회복하고, 흡수는 일시적으로 추가 체력을 줘요. 발광은 블록 너머로도 윤곽이 보이게 해요. 허기는 허기 막대를 더 빨리 소모시키고, 멀미는 화면을 일렁이게 해요.','우유 병은 이로운 효과도 지울 수 있어요. 해로운 효과만 골라 한 개를 지우려면 핫 코코아를 쓰세요. 0.8초·2.4초 섭취는 먹는 데 걸리는 시간이에요.'],
 ['stove','처음 준비할 도구','아래에서 도구를 선택하면 필요한 재료와 제작대 배치를 확인할 수 있어요.']
 ];
 return '<div class="guide">'+parts.map(([k,t,...ps])=>'<section><h3>'+img(k,35)+t+'</h3>'+ps.map(p=>'<p>'+p+'</p>').join('')+(k==='stove'?'<div class="next">'+items.filter(i=>i.g===15).map(i=>link(i.id)).join('')+'</div>':'')+'</section>').join('')+'</div>'
}
function dialogTitle(t){return '<div class="titleline"><h2 id="dialogTitle">'+t+'</h2><button class="close" data-close aria-label="닫기">'+ic('close',24)+'</button></div>'}
function show(t,body,type){
 restartCycle();
 activeDialog=type;sheet.innerHTML=dialogTitle(t)+body+'<p hidden id="modalStatus" class="status" role="status"></p>';
 if(!popup.open)popup.showModal();popup.scrollTop=0;$('.close').focus({preventScroll:true})
}
function dismiss(){activeDialog='';if(popup.open)popup.close()}
function closeSheet(){if(state.item){state.item='';write()}dismiss()}
function link(k){return '<button data-open="'+k+'">'+img(k,25)+byId.get(k).n+'</button>'}
// Items without their own cookbook entry. One short acquisition hint per ingredient.
const obtain={
 apple:'참나무나 짙은 참나무의 잎이 사라질 때 가끔 떨어져요.',
 baked_potato:'감자를 화로에 구워요.', beef:'소를 잡아 얻어요.',beetroot:'경작지에서 다 자란 비트를 수확해요.',
 blue_egg:'추운 지역의 닭이 낳아요.',brown_egg:'더운 지역의 닭이 낳아요.',egg:'온대 지역의 닭이 낳아요.',
 bone:'스켈레톤을 처치해 얻어요.',bone_meal:'뼈 1개를 조합하면 뼛가루 3개가 나와요.',
 bowl:'제작대에 판자 3개를 V자로 놓으면 그릇 4개가 나와요.',
 brick:'점토 덩이를 화로에 구워요.',bricks:'벽돌 아이템 4개를 2×2로 놓아요.',
 brown_mushroom:'어두운 곳이나 버섯 들판에서 갈색 버섯을 채집해요.',
 red_mushroom:'어두운 곳이나 버섯 들판에서 빨간색 버섯을 채집해요.',
 shelf_mushroom:'선반 버섯을 직접 채집하거나 떠돌이 상인에게서 구할 수 있어요.',
 bucket:'제작대에 철 주괴 3개를 V자로 놓아요.',
 campfire:'맨 아래에 원목 3개, 중앙에 석탄이나 숯 1개, 그 위와 양옆에 막대기 3개를 놓아요.',
 carrot:'경작지에서 다 자란 당근을 수확해요. 당근 자체를 다시 심을 수 있어요.',
 chicken:'닭을 잡아 얻어요.',cocoa_beans:'정글 나무 원목에 달린 다 자란 코코아 열매를 수확해요.',
 cod:'낚시를 하거나 대구를 잡아요.',salmon:'낚시를 하거나 연어를 잡아요.',
 crimson_fungus:'네더의 진홍빛 숲에서 채집해요.',warped_fungus:'네더의 뒤틀린 숲에서 채집해요.',
 dried_kelp:'다시마를 화로에 구워요.',glass_bottle:'제작대에 유리 3개를 V자로 놓으면 유리병 3개가 나와요.',
 glow_berries:'동굴 덩굴에 달린 발광 열매를 우클릭해요.',glow_lichen:'동굴 벽의 발광 이끼를 가위로 채집해요.',
 golden_carrot:'당근 하나를 금 조각 8개로 둘러싸요.',hanging_roots:'매달린 뿌리를 가위로 채집해요.',
 hay_block:'밀 9개로 제작대의 모든 칸을 채워요.',honey_bottle:'꿀이 가득 찬 벌집이나 벌통에 유리병을 사용해요. 아래에 모닥불을 피우면 벌이 화내지 않아요.',
 ice:'섬세한 손길이 부여된 도구로 얼음을 캐요.',ink_sac:'오징어를 잡아 얻어요.',
 iron_ingot:'철 원석을 화로나 용광로에 제련해요.',melon:'수박 조각 9개로 제작대의 모든 칸을 채워요.',
 milk_bucket:'빈 양동이를 들고 소를 우클릭해요.',mutton:'양을 잡아 얻어요.',porkchop:'돼지를 잡아 얻어요.',
 potato:'경작지에서 다 자란 감자를 수확해요. 감자 자체를 다시 심을 수 있어요.',
 pumpkin:'다 자란 호박 줄기 옆에 열린 호박을 수확해요.',rabbit:'토끼를 잡아 얻어요.',
 rotten_flesh:'좀비를 처치해 얻어요.',stick:'판자 2개를 세로로 놓으면 막대기 4개가 나와요.',
 sugar:'사탕수수 1개를 설탕 1개로 조합해요.',sweet_berries:'다 자란 달콤한 열매 덤불을 우클릭해요.',
 water_bucket:'빈 양동이로 물 근원을 떠요.',wheat:'경작지에 밀 씨앗을 심고 다 자란 밀을 수확해요.',
 wooden_shovel:'맨 위에 판자 하나를 놓고 그 아래에 막대기 2개를 세로로 놓아요.'
};
for(const key of Object.keys(labels).filter(k=>k.endsWith('_planks'))){
 obtain[key]=key==='bamboo_planks'?'대나무 블록 1개를 판자 2개로 조합해요.':
 /^(crimson|warped)/.test(key)?'같은 종류의 자루 1개를 판자 4개로 조합해요.':'같은 종류의 원목 1개를 판자 4개로 조합해요.';
}
// Inputs with a real recipe elsewhere in the book (for example, a slice of pie).
const byProduct=new Map();
for(const item of items)for(const r of item.extra){
 for(const [key] of r[2])if(!byId.has(key)&&key.endsWith('_slice'))byProduct.set(key,r);
}
const roasted=['beef','chicken','cod','mutton','porkchop','rabbit','salmon'];
for(const k of roasted)byProduct.set('cooked_'+k,['굽기',[[labels[k],1,[k]]],[['cooked_'+k,1]]]);
const trail=[];
function panel(r){
 return '<section class="recipe-panel" data-station="'+station(r)+'"><h4>'+emblem(r)+stationLabel(r)+'</h4>'+diagram(r)+'</section>';
}
function fold(title,content){
 return '<details class="fold"><summary>'+title+'</summary>'+content+'</details>';
}
function prepare(slot){
 const keys=slot.dataset.options.split(' '),key=slot.dataset.key;
 if(prep.open&&trail.at(-1).key===key)return;
 if(trail.length)trail.at(-1).y=prep.scrollTop;
 trail.push({keys,key,y:0});
 drawPrep();
}
function drawPrep(){
 const {keys,key,y}=trail.at(-1),i=byId.get(key);
 const r=i?mainRecipe(i):byProduct.get(key);
 const canBack=trail.length>1;
 let s='<div class="titleline">'+(canBack?'<button data-previous aria-label="이전 재료">‹</button>':'')+'<h2 id="prepTitle">재료 준비하기</h2><button class="close" data-end aria-label="준비법 닫기">'+ic('close',23)+'</button></div>';
 s+='<div class="ingredient-name">'+img(key,38)+'<h3>'+labels[key]+'</h3></div>';
 if(keys.length>1)s+='<div class="substitutes" role="group" aria-label="이 칸에 쓸 수 있는 재료">'+keys.map(k=>'<button data-swap="'+k+'" aria-pressed="'+(k===key)+'" title="'+labels[k]+'" aria-label="'+labels[k]+'">'+img(k,24)+'</button>').join('')+'</div>';
 if(i&&(i.g===13||station(r)==='field'))s+='<p class="origin">'+esc(i.desc)+'</p>';
 if(r&&station(r)!=='field'&&i?.g!==13)s+=panel(r);
 if(obtain[key])s+='<p class="origin">'+obtain[key]+'</p>';
 if(i?.g===13)s+='<p class="origin">'+esc(i.note)+'</p>';
 if(i?.g!==13&&i?.extra.length){
  const others=i.extra.filter(other=>other[2].some(([k])=>k===key));
  if(others.length)s+=fold('다른 준비법',others.map(panel).join(''));
 }
 if(i?.note&&i.g!==13)s+=fold('참고', '<p>'+esc(i.note)+'</p>');
 s+='<div class="prep-links">'+(index.has(key)?'<button data-ing="'+key+'">쓰임새 보기</button>':'')+(i?'<button data-open="'+key+'">상세 보기</button>':'')+'</div>';
 prep.innerHTML=s;
 if(!prep.open)prep.showModal();
 prep.querySelector('[data-end]').focus({preventScroll:true});
 prep.scrollTop=y;
 restartCycle();
}
function endPrep(back=false){
 if(back&&trail.length>1){trail.pop();drawPrep();return}
 trail.length=0;
 if(prep.open)prep.close();
 prep.replaceChildren();
 restartCycle();
}
prep.addEventListener('cancel',e=>{e.preventDefault();endPrep(true)});
prep.addEventListener('click',e=>{if(e.target===prep&&outside(prep,e))endPrep()});
function outside(el,e){
 const box=el.getBoundingClientRect();
 return e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom;
}
function chips(sets){return sets.map(([t,n,keys])=>'<div class="each"><strong>'+esc(t)+' ×'+n+'</strong><div class="many">'+keys.map(k=>'<button data-key="'+k+'" data-options="'+k+'" aria-haspopup="dialog">'+img(k,22)+labels[k]+'</button>').join('')+'</div></div>').join('')}
function detail(i){
 const k=i.id;let s='<div class="dhead"><div class="thumb">'+img(k,64)+(i.sl?'<span class="subimg">'+img(i.sl,32)+'</span>':'')+'</div><div><h3>'+i.n+'</h3><small>'+i.en+'</small><div class="mini">'+(i.qty||'')+'</div></div></div>';
 if(i.stats||i.eff)s+='<div class="pills">'+cal(i,true)+badge(i,true)+'</div><div class="unit">'+(i.g===9?'한 그릇 기준 · 설치한 뒤 빈 그릇으로 4번 덜어 먹어요.':i.g===10?'도마에서 자른 한 조각 기준':i.id==='horse_feed'?'동물 전용':i.id==='rice_roll_medley_block'?'개별 초밥과 김밥 조각 기준':'한 번 먹을 때 기준')+'</div>';
 s+='<h4>'+(i.g===0||i.g===13?'얻는 법':'필요한 재료')+'</h4><p>'+i.desc+'</p>';
 const main=mainRecipe(i);
 s+='<section class="recipe-panel" data-station="'+station(main)+'"><h4>'+emblem(main)+stationLabel(main)+'</h4>'+diagram(main)+'</section>';
 if(station(main)==='craft')s+='<p class="muted">'+(main[0]==='조합'?'배치가 자유로워요. 그림은 레시피 북에 나오는 순서예요.':'그림처럼 재료의 상대적인 위치를 맞춰 주세요.')+'</p>';
 if(i.inputs.some(row=>row[2].length>1))s+='<p class="muted">그림은 가능한 조합 중 하나예요. 아래에서 대체 재료를 확인하세요.</p>';
 if(i.inputs.length&&i.id!=='rotten_tomato')s+='<h4>재료별 선택지</h4><div class="muted">각 줄에서 필요한 수량만큼 골라요. 재료를 누르면 쓰임새를 볼 수 있어요.</div><div class="inglist">'+chips(i.inputs)+'</div>';
 if(i.bowl)s+='<div class="next"><b>용기 칸</b>'+img({그릇:'bowl',호박:'pumpkin',유리병:'glass_bottle'}[i.bowl],24)+i.bowl+' 1개</div>';
 let note=i.note;
 
 if(note)s+='<p class="note">'+note+'</p>';
 if(i.extra.length&&i.g!==13){
  s+='<h4>다른 조리법과 손질</h4>';
  for(const r of i.extra)s+='<div class="other recipe-panel" data-station="'+station(r)+'">'+emblem(r)+stationLabel(r)+diagram(r)+'<p>'+recipeText(i,r)+'</p></div>';
 }
 const needed=[...new Set(i.inputs.flatMap(r=>r[2]).filter(a=>byId.has(a)&&a!==k))];
 if(needed.length)s+='<h4>재료 준비하기</h4><div class="next">'+needed.map(link).join('')+'</div>';
 const uses=(index.get(k)||[]).filter(j=>j.id!==k);
 if(uses.length)s+='<h4>이 재료의 쓰임새</h4><div class="next">'+uses.map(j=>link(j.id)).join('')+'</div>';
 
 s+='<div class="dactions"><button data-save="'+k+'" aria-pressed="'+saved.has(k)+'">'+ic('mark')+(saved.has(k)?'저장됨':'저장')+'</button><button class="primary" data-share>'+ic('share')+'링크 복사</button></div>';
 show(groups[i.g],s,'item')
}
function choose(){
 show('재료 선택','<div class="qbar">'+ic('search')+'<input type="search" placeholder="재료 검색" id="iq" aria-label="재료 검색"></div><p class="info">대체 재료를 포함해 한 가지를 선택할 수 있어요.</p><div class="ingredients">'+ingredients('')+'</div>','pick');
 $('#iq').addEventListener('input',e=>{sheet.querySelector('.ingredients').innerHTML=ingredients(e.target.value)});$('#iq').focus()
}
function sources(){
 show('자료 출처와 이용 안내','<div class="source"><p>Minecraft Java 26.4 · Fabric · Farmer’s Delight Refabricated 3.6.32</p><p>아이템, 블록, 조합 칸, 화살표와 상태 효과 이미지는 해당 게임과 모드의 리소스를 사용했어요. 조리 도구와 음식·포화도·배부름 아이콘은 도감용으로 그렸어요.</p><p>기존 재료와 요리 90개에 빵·수박 조각, 야생 작물과 버섯 9개, 보관 블록 8개, 조리 도구 5개를 더한 도감이에요. 조각과 한 판, 잔치상과 1인분은 함께 표시해요.</p><p>아이템 등록 정보, 조리법, 한국어 번역과 공통 태그를 대조했어요. 모든 조합을 게임 안에서 직접 시험한 것은 아니며, 애드온과 서버 설정에 따라 달라질 수 있어요.</p><a href="https://modrinth.com/mod/farmers-delight-refabricated/version/26.4-3.6.32">모드 배포 파일</a><a href="https://github.com/MehVahdJukaar/FarmersDelightRefabricated">모드 소스와 아이콘 · vectorwing 및 Refabricated 팀</a><a href="https://modrinth.com/mod/fabric-api/version/PBs6hru1">Fabric API 공통 재료 태그</a><a href="https://github.com/misode/mcmeta/tree/26.4-data/data/minecraft/tags/item">Minecraft 26.4 재료 분류</a><a href="https://github.com/InventivetalentDev/minecraft-assets">기본 게임 아이콘 © Mojang Studios</a><p>저장함은 현재 기기의 브라우저에만 보관돼요. 공유 링크에는 선택한 요리나 검색 조건이 포함돼요.</p><details><summary>모드 라이선스</summary><div class="license">'+esc(DB.license)+'</div></details></div>','sources')
}
function load(){if(prep.open)endPrep();state=read();render();if(state.item)detail(byId.get(state.item));else dismiss()}
window.addEventListener('hashchange',load);
window.addEventListener('scroll',()=>$('#up').hidden=scrollY<600,{passive:true});
$('#up').onclick=()=>window.scrollTo(0,0);
$('#q').oninput=e=>update({q:e.target.value,tab:state.tab==='guide'?'':state.tab});
$('#clearQ').onclick=()=>{update({q:''});$('#q').focus()};
for(const [el,k] of [['#method','method'],['#effect','fx'],['#sort','sort']])$(el).onchange=e=>update({[k]:e.target.value});
$('#pick').onclick=choose;$('#sources').onclick=sources;
popup.addEventListener('cancel',e=>{e.preventDefault();closeSheet()});popup.onclick=e=>{if(e.target===popup&&outside(popup,e))closeSheet()};
document.addEventListener('keydown',e=>{if(e.key==='/'&&!prep.open&&!popup.open&&document.activeElement.tagName!=='INPUT'){e.preventDefault();$('#q').focus()}});
document.addEventListener('click',e=>{
 const hit=e.target.closest('button,.openCard');
 if(!hit)return;
 const b=hit.classList.contains('dish-open')?hit.closest('.openCard'):hit;
 const x=b.dataset;
 if(x.options){prepare(b);return}
 if('end' in x){endPrep();return}
 if('previous' in x){endPrep(true);return}
 if(x.swap){
  const frame=trail.at(-1);
  frame.key=x.swap;frame.y=0;drawPrep();
  prep.querySelector('[data-swap="'+x.swap+'"]').focus({preventScroll:true});
  return;
 }
 const fromPrep=prep.open;
 if(fromPrep)endPrep();
 if('share' in x)share();
 else if('close' in x)closeSheet();
 else if(x.save)bookmark(x.save);
 else if('view' in x)update({view:x.view||'full'});
 else if('cat' in x)update({cat:x.cat});
 else if(x.tab){update({tab:x.tab==='all'?'':x.tab},true);window.scrollTo(0,0)}
 else if(x.open){state.item=x.open;write(true);detail(byId.get(x.open))}
 else if(x.ing){const reset=fromPrep||!!state.item||state.tab==='ingredients';update({ing:x.ing},reset,true)}
 else if(x.remove)update({[x.remove]:''});
 else if('reset' in x)update({tab:state.tab},true)
});
load()
