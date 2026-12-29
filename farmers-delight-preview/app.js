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
let saved=new Set();try{saved=new Set(JSON.parse(localStorage.getItem('fdkr-preview-saved-v1')||'[]').filter(k=>byId.has(k)))}catch{}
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
function bookmark(k){saved.has(k)?saved.delete(k):saved.add(k);let ok=true;try{localStorage.setItem('fdkr-preview-saved-v1',JSON.stringify([...saved]))}catch{ok=false}
 const y=sheet.parentElement.scrollTop;render();if(state.item){detail(byId.get(state.item));popup.scrollTop=y}
 info(ok?(saved.has(k)?'이 브라우저의 저장함에 담았어요.':'저장함에서 뺐어요.'):'이 브라우저에서는 탭을 닫으면 저장 내역이 사라져요.')}
async function share(){
 const u=new URL(location.href);const p=new URLSearchParams(u.hash.slice(1));if(state.item){u.hash='item='+state.item}else if(state.tab==='saved'){p.delete('tab');u.hash=p.toString()}const url=u.href;
 try{await navigator.clipboard.writeText(url);info(state.item?'요리 링크를 복사했어요.':'현재 화면의 링크를 복사했어요.')}
 catch{window.prompt('이 링크를 복사해서 공유하세요.',url)}
}
// Hunger uses the two points per shank convention of the in-game HUD.
function hunger(points){
 if(!points)return '';
 const units=points/2;
 const slot=part=>'<span class="shank '+part+'">'+img('food_'+part,18)+'</span>';
 const name='허기 회복 '+units+'칸';
 return '<span class="hunger" role="img" aria-label="'+name+'" title="'+name+'">'+slot('full').repeat(Math.floor(units))+(points%2?slot('half'):'')+'</span>';
}
const drop='<svg aria-hidden="true" viewBox="0 0 16 16" class="metric" fill="currentColor" fill-rule="evenodd" shape-rendering="crispEdges"><path d="M7 1h2v2h2v2h2v2h1v5h-1v2h-2v1H5v-1H3v-2H2V7h1V5h2V3h2z M4 8h2v3h2v2H5v-1H4z"/></svg>';
// Secondary values such as eating speed and the chance of a negative effect
// have different meanings from duration, and are kept separate.
const specialEffects={
 milk_bottle:[['milk_bucket','무작위 효과 1개 제거','즉시']],
 hot_cocoa:[['milk_bottle','무작위 해로운 효과 1개 제거','즉시']],
 melon_juice:[['instant_health','즉시 치유 · 하트 1칸','즉시']],
 melon_popsicle:[['water_bucket','불 끄기','즉시']],
 apple_cider:[['absorption','흡수 Ⅰ','1분']],
 rabbit_stew:[['nourishment','배부름','5분'],['jump_boost','점프 강화 Ⅱ','10초']],
 dog_food:[['speed','속도 증가 Ⅰ','5분'],['strength','힘 Ⅰ','5분'],['resistance','저항 Ⅰ','5분']],
 horse_feed:[['speed','속도 증가 Ⅱ','5분'],['jump_boost','점프 강화 Ⅰ','5분']]
};
function effectsOf(i){
 if(specialEffects[i.id])return specialEffects[i.id];
 const hit=i.eff.match(/(배부름|속도 증가|재생|발광|허기|멀미) (\d+[분초])/);
 if(!hit)return [];
 const [,name,duration]=hit;
 const key={'배부름':'nourishment','속도 증가':'speed','재생':'regeneration','발광':'glowing','허기':'hunger','멀미':'nausea'}[name];
 return [[key,name,duration,i.eff.includes('30%')?'30%':'']];
}
function effectLine(i,full=false){
 const list=effectsOf(i);
 if(!list.length)return '';
 const pet=i.id==='dog_food'?'늑대':i.id==='horse_feed'?'말 등':'';
 const describe=([key,name,time,chance])=>[pet,name,time,chance].filter(Boolean).join(' · ');
 const title=list.map(describe).join(', ');
 if(!full){
  const rows=new Map();
  for(const [key,,time] of list)rows.set(time,(rows.get(time)||'')+img('fx_'+key,18));
  const glyphs=[...rows].map(([time,icons])=>'<span class="fx-small">'+icons+'<b>'+time+'</b></span>').join('');
  return '<span class="fx-mini'+(list[0][3]?' hazard':'')+'" title="'+title+'" aria-label="'+title+'" role="img">'+glyphs+'</span>';
 }
 return '<div class="conditions">'+list.map(([key,name,time,chance])=>'<span class="effect-label '+(chance?'hazard':'')+'">'+img('fx_'+key,20)+'<b>'+name+'</b><span>'+time+'</span>'+(chance?'<em>확률 '+chance+'</em>':'')+'</span>').join('')+'</div>';
}
function cardInfo(i){
 const food=hunger(i.stats?.[0]),fx=effectLine(i);
 if(!food&&!fx)return '';
 const pet=i.id==='dog_food'?'늑대':i.id==='horse_feed'?'말 등':'';
 return '<div class="card-readout">'+food+(pet?'<span class="animal-caption">'+pet+'</span>':'')+fx+'</div>';
}
function nutrition(i){
 const food=hunger(i.stats?.[0]),fx=effectLine(i,true);
 if(!food&&!fx)return '';
 const base=i.g===9?'한 그릇':i.g===10?'한 조각':i.id==='kelp_roll'?'한 줄':i.id==='dog_food'?'플레이어':'';
 const target=i.id==='dog_food'?'늑대 효과':i.id==='horse_feed'?'동물 효과':'효과';
 return '<div class="nutrition">'+(food?'<div class="nutrition-row"><span class="caption">'+(base||'허기 회복')+'</span>'+food+'<span class="sat-value">'+drop+'포화도 <b>'+i.stats[1]+'</b></span></div>':'')+(fx?'<div class="nutrition-row"><span class="caption">'+target+'</span>'+fx+'</div>':'')+'</div>';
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
const cycleRate=1000;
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
 if(i.id==='rotten_tomato')return '익은 토마토 수확 · 5%';
 if(i.id==='rice_panicle')return '얕은 물에 심은 벼 수확';
 if(!i.extra.includes(r)||i.g===13)return i.desc;
 return r[1].map(([name,n])=>name+(n>1?' ×'+n:'')).join(' + ')+' → '+r[2].map(([k,n])=>labels[k]+(n>1?' ×'+n:'')).join(' + ');
}
function card(i){
 const r=selectRecipe(i);
 const text=recipeText(i,r);
 const unit=i.g===9?'한 그릇':i.g===10?'한 조각':'';
 const detailValues=[unit,i.stats?.[0]?drop+'포화도 <b>'+i.stats[1]+'</b>':'',i.qty&&!i.qty.startsWith('×')?i.qty:''].filter(Boolean);
 return '<article class="card" data-station="'+station(r)+'"><div class="openCard" data-open="'+i.id+'">'+
 '<div class="card-head"><div class="line">'+emblem(r)+'<h3><button class="dish-open" aria-label="'+i.n+' 상세 보기">'+i.n+'</button></h3></div>'+cardInfo(i)+'</div>'+
 diagram(r)+'<span class="desc">'+esc(text)+'</span>'+
 (detailValues.length?'<span class="meta">'+detailValues.map(value=>'<span class="about">'+value+'</span>').join('')+'</span>':'')+
 '</div><button class="book" data-save="'+i.id+'" aria-label="'+i.n+' 저장" aria-pressed="'+saved.has(i.id)+'">'+ic('mark',20)+'</button></article>';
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
 const entries=[
 ['kelp_roll','조합표 읽는 법',[['왼쪽','필요한 재료 · 한 칸에 한 개'],['오른쪽','완성품 · 숫자가 없으면 한 개'],['재료 선택','이미지를 누르면 준비법과 대체 재료 표시'],['교체 주기','사용 가능한 재료를 1초마다 순환']]],
 ['fried_rice','허기와 포화도',[['허기 회복','고기 하나는 한 칸, 반쪽은 반 칸'],['최대 허기','열 칸'],['포화도','허기보다 먼저 소모 · 현재 허기 점수까지만 저장'],['기준','한 번 먹는 양 · 잔치는 한 그릇, 파이는 한 조각']]],
 ['cooking_pot','냄비와 용기',[['열원','켜진 난로 · 모닥불 · 마그마 블록'],['재료','여섯 칸 · 같은 재료도 한 개씩 나눠 놓기'],['별도 용기','그릇 · 유리병 · 호박']]],
 ['iron_knife','제작대와 도마',[['정형','표시된 상대 위치 유지'],['비정형','빈칸에 자유 배치'],['제작대 용기','다른 재료와 함께 배치'],['도마','재료를 놓고 식칼로 우클릭']]],
 ['nourishment','배부름',[['효과','달리기·점프에 따른 허기 소모 억제'],['섭취','허기가 가득 차도 가능'],['자연 회복','허기 9칸 이상에서 체력 회복 중 소모 가능']]],
 ['cabbage_leaf','재료 선택',[['양배추류','통양배추 · 양배추 잎'],['우유류','우유 병 · 우유 양동이'],['달걀','일반 · 파란색 · 갈색'],['버섯','갈색 · 빨간색 · 선반 버섯'],['예외','재료별 허용 범위는 각 요리의 선택 목록 참고']]],
 ['salmon_slice','고기와 생선',[['생선류','대구 · 연어 · 각 생선의 살점'],['고기류','소 · 돼지 · 닭 · 양 · 토끼'],['가공','생고기와 익힌 고기 구별 · 햄은 별도 재료']]],
 ['roast_chicken_block','한 상 차리기',[['잔치 요리','설치 후 빈 그릇으로 우클릭 · 네 그릇'],['모듬 초밥','빈손으로 여덟 번 꺼내기'],['파이와 케이크','한 판에 각각 4조각 · 7조각'],['김밥','한 줄을 도마에서 3조각으로 손질']]],
 ['hot_cocoa','특수 효과',[['재생','지속 시간 동안 체력 회복'],['흡수','임시 추가 하트'],['발광','블록 너머로 윤곽 표시'],['허기','허기 소모 가속'],['멀미','화면 흔들림'],['우유 병','무작위 효과 한 개 제거'],['핫 코코아','해로운 효과 한 개 제거']]],
 ['stove','조리 도구',[]]];
 return '<div class="guide">'+entries.map(([k,t,list])=>'<section><h3>'+img(k,32)+t+'</h3>'+rows(list)+(k==='stove'?'<div class="next">'+items.filter(i=>i.g===15).map(i=>link(i.id)).join('')+'</div>':'')+'</section>').join('')+'</div>';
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
 apple:'참나무·짙은 참나무 잎이 사라질 때 낮은 확률로 획득',
 baked_potato:'화로에 감자 굽기',beef:'소 사냥',beetroot:'경작지에서 다 자란 비트 수확',
 blue_egg:'한랭 지역 닭의 알',brown_egg:'더운 지역 닭의 알',egg:'온대 지역 닭의 알',
 bone:'스켈레톤 처치',bone_meal:'뼈 1개 → 뼛가루 3개',
 bowl:'판자 3개를 V자 배치 → 그릇 4개',
 brick:'화로에 점토 덩이 굽기',bricks:'벽돌 4개를 2×2로 배치',
 brown_mushroom:'어두운 곳·버섯 들판에서 채집',red_mushroom:'어두운 곳·버섯 들판에서 채집',
 shelf_mushroom:'직접 채집 또는 떠돌이 상인과 거래',
 bucket:'철 주괴 3개를 V자 배치',
 campfire:'하단 원목 3개 · 중앙 석탄 또는 숯 1개 · 위와 양옆에 막대기 3개',
 carrot:'경작지에서 수확 · 당근으로 다시 심기',
 chicken:'닭 사냥',cocoa_beans:'정글 나무 원목에서 익은 코코아 열매 수확',
 cod:'낚시 또는 대구 사냥',salmon:'낚시 또는 연어 사냥',
 crimson_fungus:'네더의 진홍빛 숲에서 채집',warped_fungus:'네더의 뒤틀린 숲에서 채집',
 dried_kelp:'화로에 다시마 굽기',glass_bottle:'유리 3개를 V자 배치 → 유리병 3개',
 glow_berries:'열매가 달린 동굴 덩굴 우클릭',glow_lichen:'동굴 벽에서 가위로 채집',
 golden_carrot:'중앙 당근 1개 · 둘레에 금 조각 8개',hanging_roots:'가위로 채집',
 hay_block:'밀 9개를 3×3으로 배치',honey_bottle:'꿀이 가득 찬 벌집·벌통에 유리병 사용',
 ice:'섬세한 손길이 부여된 도구로 채굴',ink_sac:'오징어 사냥',
 iron_ingot:'화로·용광로에서 철 원석 제련',melon:'수박 조각 9개를 3×3으로 배치',
 milk_bucket:'빈 양동이를 들고 소 우클릭',mutton:'양 사냥',porkchop:'돼지 사냥',
 potato:'경작지에서 수확 · 감자로 다시 심기',
 pumpkin:'다 자란 줄기 옆의 호박 수확',rabbit:'토끼 사냥',
 rotten_flesh:'좀비 처치',stick:'판자 2개를 세로로 배치 → 막대기 4개',
 sugar:'사탕수수 1개 → 설탕 1개',sweet_berries:'다 자란 열매 덤불 우클릭',
 water_bucket:'빈 양동이로 물 근원 우클릭',wheat:'경작지에 밀 씨앗을 심어 수확',
 wooden_shovel:'위에 판자 1개 · 아래에 막대기 2개를 세로로 배치'
};
for(const key of Object.keys(labels).filter(k=>k.endsWith('_planks'))){
 obtain[key]=key==='bamboo_planks'?'대나무 블록 1개 → 판자 2개':
 /^(crimson|warped)/.test(key)?'같은 종류의 자루 1개 → 판자 4개':'같은 종류의 원목 1개 → 판자 4개';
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
 
 if(r&&station(r)!=='field'&&i?.g!==13)s+=panel(r);
 if(obtain[key])s+=rows([['준비법',obtain[key]],...(key==='honey_bottle'?[['벌 진정','채집 전 벌집 아래에 모닥불 설치']]:[])]);
 if(i)s+=facts(i);
 if(i?.g!==13&&i?.extra.length){
  const others=i.extra.filter(other=>other[2].some(([k])=>k===key));
  if(others.length)s+=fold('다른 준비법',others.map(panel).join(''));
 }
 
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
// Only facts which add information beyond the displayed recipe.
const infoRows={
 tomato:[['수확','다 자란 덩굴을 빈손으로 우클릭 · 1~2개']],
 rotten_tomato:[['수확','토마토 수확 시 5% 확률'],['활용','투척 · 씨앗 제작 가능 / 소스 제작 불가']],
 onion:[['재배','수확한 양파를 경작지에 다시 심기']],
 rice_panicle:[['재배','물 한 칸 깊이의 흙에 쌀 심기']],
 rice:[['재배','얕은 물에 심어 벼로 수확']],
 cabbage_leaf:[['환산','양배추 1통 ↔ 잎 2장']],
 milk_bottle:[['활용','양동이 1개로 우유 4회분 확보']],
 wheat_dough:[['용기 반환','조합 후 물이 든 양동이 그대로 반환']],
 minced_beef:[['손질','미트볼 파스타에는 생으로, 햄버거에는 패티로 굽기']],
 ham:[['획득','식칼로 돼지 처치 시 기본 50% · 호글린도 가능'],['불에 탄 경우','훈제 햄으로 획득']],
 cooked_rice:[['조리','물 양동이 없이 조리 가능']],
 fried_rice:[['쌀 선택','볶음밥은 생쌀, 초밥과 김밥은 지은 밥']],
 mushroom_rice:[['버섯 선택','같은 종류 2개도 가능']],
 kelp_roll:[['허기 비교','한 줄 그대로 6칸 · 세 조각으로 먹으면 총 9칸']],
 rice_roll_medley_block:[['꺼내기','설치 후 빈손으로 우클릭 · 총 8개'],['개당 회복','김밥 조각 3칸 · 연어와 대구 초밥 3½칸']],
 nether_salad:[['멀미','화면이 일렁이는 효과']],
 roast_chicken_block:[['손질','썰지 않은 통닭만 사용 가능']],
 gleaming_salad_block:[['조명','남아 있는 양에 따라 밝기 변화']],
 apple_pie:[['먹는 법','설치 후 빈손으로도 섭취 가능']],
 sweet_berry_cheesecake:[['소분','설치 후 식칼로 우클릭하면 한 조각씩 획득']],
 apple_cider:[['흡수','추가 하트 2칸']],
 melon_popsicle:[['주의','불은 꺼지지만 화염 저항은 부여되지 않음']],
 glow_berry_custard:[['발광','블록 너머에서도 윤곽 표시']],
 dog_food:[['대상','길들인 늑대 · 체력 전부 회복'],['허기와 포화도','플레이어가 먹을 때만 적용']],
 horse_feed:[['대상','길들인 말·스켈레톤 말·좀비 말·당나귀·노새·라마'],['회복','체력 전부 회복']],
 cutting_board:[['사용법','도마 위에 재료를 놓고 식칼로 우클릭']],
 iron_knife:[['사용처','도마 손질 · 돼지와 호글린 사냥']],
 cooking_pot:[['설치','불붙은 난로 또는 모닥불 위'],['용기','그릇·유리병·호박은 별도 칸에 놓기']],
 stove:[['용도','냄비와 프라이팬 아래에 놓는 열원']],
 skillet:[['사용법','열원 위에 올려 구이 재료 익히기']]
};
function rows(list){
 if(!list.length)return '';
 return '<dl class="facts">'+list.map(([title,value])=>'<div><dt>'+esc(title)+'</dt><dd>'+esc(value)+'</dd></div>').join('')+'</dl>';
}
function facts(i){
 const list=[];
 if(i.g===13){
  list.push(['발견 위치',i.desc]);
  const chance=i.note.split(' + ').filter(t=>t.includes('%')).map(t=>t.replace(/ 획득. */,'')).join(' · ');
  if(chance)list.push(['추가 획득',chance]);
 }else if(station(mainRecipe(i))==='field'&&!['ham','rotten_tomato','rice_panicle'].includes(i.id))list.push(['획득',i.desc]);
 if(i.g===14){
  list.push(['다시 꺼내기','보관 블록 1개를 조합하면 낱개 9개로 회수']);
  if(i.note.includes('설정'))list.push(['설정','기본 작물 상자 활성화 필요']);
 }
 if(i.g===9)list.push(['덜어 먹기','설치 후 빈 그릇으로 우클릭 · 총 4인분']);
 if(i.tool==='굽기')list.push(['굽는 시간','화로 10초 · 훈연기 5초'+(i.id==='bread'?'':' · 모닥불 30초')]);
 const speed=i.eff.match(/([0-9.]+초) 섭취/);
 if(speed)list.push(['섭취 시간',speed[1]]);
 if(i.note.includes('배가 가득'))list.push(['섭취 조건','허기가 가득 차도 가능']);
 list.push(...(infoRows[i.id]||[]));
 return rows(list);
}
function chips(sets){
 return '<ul class="components">'+sets.map(([name,n,keys])=>{
  const options=keys.length>1;
  const group=keys.map(k=>'<button data-key="'+k+'" data-options="'+k+'" aria-haspopup="dialog" title="'+esc(labels[k])+' 준비하기">'+img(k,23)+esc(labels[k])+'</button>').join('');
  return '<li class="'+(options?'pick-one':'single')+'">'+(options?'<div class="group-title"><strong>'+esc(name)+'</strong><small>선택</small></div>':'')+'<div class="chip-group">'+group+'</div><b>×'+n+'</b></li>';
 }).join('')+'</ul>';
}
function detail(i){
 const k=i.id,r=selectRecipe(i),primary=mainRecipe(i);
 const extra=[primary,...i.extra].filter(other=>other[1]!==r[1]||other[0]!==r[0]);
 const en='<small>'+esc(i.en)+'</small>';
 let s='<div class="dhead"><div class="thumb">'+img(k,54)+(i.sl?'<span class="subimg">'+img(i.sl,28)+'</span>':'')+'</div><div><h3>'+i.n+'</h3>'+en+'</div>'+(i.qty?'<strong class="yield">'+esc(i.qty)+'</strong>':'')+'</div>';
 s+=nutrition(i)+panel(r);
 if(r[1].length&&i.g!==13&&station(r)!=='field'){
  s+='<h4 class="subhead">필요한 재료</h4>'+chips(r[1]);
 }
 if(r[4])s+='<div class="vessel"><b>용기 칸</b><button data-key="'+vessel[r[4]]+'" data-options="'+vessel[r[4]]+'">'+img(vessel[r[4]],22)+r[4]+'</button><b>×1</b></div>';
 s+=facts(i);
 if(extra.length)s+='<h4 class="subhead">다른 조리법과 손질</h4>'+extra.map(panel).join('');
 const needed=[...new Set(r[1].flatMap(row=>row[2]).filter(a=>byId.has(a)&&a!==k))];
 if(needed.length)s+='<h4 class="subhead">재료 준비하기</h4><div class="next">'+needed.map(link).join('')+'</div>';
 const uses=(index.get(k)||[]).filter(j=>j.id!==k);
 if(uses.length)s+='<h4 class="subhead">이 재료의 쓰임새</h4><div class="next">'+uses.map(j=>link(j.id)).join('')+'</div>';
 s+='<div class="dactions"><button data-save="'+k+'" aria-pressed="'+saved.has(k)+'">'+ic('mark')+(saved.has(k)?'저장됨':'저장')+'</button><button class="primary" data-share>'+ic('share')+'링크 복사</button></div>';
 show(groups[i.g],s,'item');
}
function choose(){
 show('재료 선택','<div class="qbar">'+ic('search')+'<input type="search" placeholder="재료 검색" id="iq" aria-label="재료 검색"></div><p class="info">대체 재료를 포함해 한 가지를 선택할 수 있어요.</p><div class="ingredients">'+ingredients('')+'</div>','pick');
 $('#iq').addEventListener('input',e=>{sheet.querySelector('.ingredients').innerHTML=ingredients(e.target.value)});$('#iq').focus()
}
function sources(){
 show('자료 출처와 이용 안내','<div class="source"><p>Minecraft Java 26.4 · Fabric · Farmer’s Delight Refabricated 3.6.32</p><p>아이템, 블록, 조합 칸, 화살표와 상태 효과 이미지는 해당 게임과 모드의 리소스를 사용했어요. 허기와 효과는 게임과 모드의 아이콘을 사용했어요. 조리 도구와 포화도 기호는 도감용으로 그렸어요.</p><p>기존 재료와 요리 90개에 빵·수박 조각, 야생 작물과 버섯 9개, 보관 블록 8개, 조리 도구 5개를 더한 도감이에요. 조각과 한 판, 잔치상과 1인분은 함께 표시해요.</p><p>아이템 등록 정보, 조리법, 한국어 번역과 공통 태그를 대조했어요. 모든 조합을 게임 안에서 직접 시험한 것은 아니며, 애드온과 서버 설정에 따라 달라질 수 있어요.</p><a href="https://modrinth.com/mod/farmers-delight-refabricated/version/26.4-3.6.32">모드 배포 파일</a><a href="https://github.com/MehVahdJukaar/FarmersDelightRefabricated">모드 소스와 아이콘 · vectorwing 및 Refabricated 팀</a><a href="https://modrinth.com/mod/fabric-api/version/PBs6hru1">Fabric API 공통 재료 태그</a><a href="https://github.com/misode/mcmeta/tree/26.4-data/data/minecraft/tags/item">Minecraft 26.4 재료 분류</a><a href="https://github.com/InventivetalentDev/minecraft-assets">기본 게임 아이콘 © Mojang Studios</a><p>저장함은 현재 기기의 브라우저에만 보관돼요. 공유 링크에는 선택한 요리나 검색 조건이 포함돼요.</p><details><summary>모드 라이선스</summary><div class="license">'+esc(DB.license)+'</div></details></div>','sources')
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
