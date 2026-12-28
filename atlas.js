'use strict';
const $=id=>document.getElementById(id), {records,pages,group,volumes,warnings}=DB;
const esc=x=>String(x??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const byId=new Map([...records,...pages].map(r=>[r.id,r])), get=k=>byId.get(k), books=Object.fromEntries(volumes.map(v=>[v.id,v]));
const picks=DB.picks.map(get),images=records.filter(r=>!['AI','EPS','PDF'].includes(r.g)),vectors=records.filter(r=>['AI','EPS'].includes(r.g));
const S=AtlasSearch;
const thumb=r=>'预览/'+(r.g==='PDF'?r.src:r.id)+'.webp';
const dest=r=>r.large||thumb(r);
const direct=r=>location.href.split('#')[0]+'#'+r.id;
const pageRef=r=>books[r.g].title+' · 第 '+r.p+' 页';
const isPick=r=>DB.picks.includes(r.id);
const label=r=>r.p?books[r.g].title:group[r.g];
const desc=r=>r.title||r.desc||(r.s?'检索词 · '+r.s.slice(0,36):'图版或无文字页');
let all=[],per=48,start=0,mode='all',active,trail=[],terms=[],hold=false,query,onlyHares=false,seenHares=0,totalHit=0;
const kinds={all:'全库',recent:'新增',picks:'精选图',images:'图像',vectors:'矢量',books:'书目',pages:'书页'};
const batches=['纹样图鉴','石窟线描','隋唐五代','魏晋南北朝','两宋','秦汉','商周','春秋战国','元明','清代','青铜器'];
const featured=['PDF-033','XJ-070','ST-241','WJ-345','XJ-119','QTG-033','QD-366','LS-135','XJ-187','ST-242','XJ-047','QH-091','XJ-130','CQ-013','YM-022','SZ-006','QD-174','XJ-001','XJ-113','ST-036'];
const recent=[...featured.map(get),...records.filter(r=>r.batch&&!featured.includes(r.id))];
const newPages=pages.filter(r=>r.batch);
const sel=$('filter'),q=$('q'),style=$('style'),pop=$('pop'),info=$('info');
for(const r of [...records,...pages]){
 let extra=r.g.startsWith('M')&&!/榆林窟|西千佛洞/.test((r.title||'')+(r.desc||''))?'莫高窟'+r.g.slice(1)+'窟':'';
 if(['M290-227','M014-037','M009-113','M085-037','M112-135','M428-132','PDF-019_215'].includes(r.id))extra+=' 神兽 瑞兽 造型 藏兽';
 if(['M085-193','M085-194','PDF-023_141'].includes(r.id))extra+=' 铜镜心愿铺 镜子 道具';
 if(['M428-129','M428-131','G-044','D-067'].includes(r.id))extra+=' 双人 合作 解谜 机关';
 if(['M112-113','M112-004','M154-058'].includes(r.id))extra+=' 初遇 信任 等待 靠近';
 const cross={'M420-129':['PDF-013_163'],'PDF-013_163':['M420-129'],'PDF-013_161':['PDF-013_162','D-063'],'PDF-013_162':['PDF-013_161'],'PDF-013_229':['PDF-013_230'],'PDF-013_230':['PDF-013_229'],'PDF-013_174':['D-062'],'D-062':['PDF-013_174'],'D-063':['PDF-013_161'],'D-072':['PDF-014_020'],'PDF-014_020':['D-072']}[r.id];
 if(cross)for(const id of cross)if(!r.refs.includes(id))r.refs.push(id);
 if(r.id==='M420-129')r.src=cross[0];
 if(r.id==='Z-080'){
   r.desc='三只兔子共用三耳，井心外围有同心圆、飞天和翼兽。构图近似 D-063，未据此认定窟号。';
   if(!r.refs.includes('D-063'))r.refs.push('D-063');
 }
 if(r.id==='D-062'||r.id==='D-063')r.desc=r.id==='D-062'?'黑色莲瓣环绕井心，绿底上三只白兔相逐。':'井心橙黄底，三只黑兔共耳，斜方框四角有飞天和翼兽。';
 if(r.id==='PDF-001_062'||r.id==='PDF-001_063')r.title=r.title.split(' 尖齿放射')[0]+' '+get(r.refs[0]).desc;
 if(r.id==='PDF-013_161')r.note='图 139 的图注见文件第 162 页。';
 if(r.id==='PDF-013_230')r.note='看上半页左侧蓝色方格。图 212 的图注在文件第 229 页，三兔画在平台栏楯上。';
 if(r.terms)r.terms=r.terms.replace(/云海与云托/g,'云托');
 const related=!r.p&&r.g!=='PDF'&&r.src?get(r.src)?.title:'';
 const plate=S.annotated[r.id];
 if(plate){
   r.hares=plate[0];r.visual=plate[1];
   if(plate[3])r.detail='hares/'+plate[3]+'.jpg';
   extra+='|'+plate[1]+'|'+plate[2];
   if(!r.title)r.title=plate[1];
 }
 if(r.g==='Z'||r.g==='L'||r.g==='EPS'&&!r.batch)extra+='|藻井';
 if(r.g==='EPS'||r.g==='AI')extra+='|矢量';
 const phrase=r.id==='D-072'?r.desc.split('。')[0]:r.desc;
 const medium=r.p?'书页':r.g==='PDF'?'书目':r.g.startsWith('M')?'照片':r.g==='D'?'整理图':'';
 const locationTag=/榆林窟|西千佛洞/.test((r.title||'')+(phrase||''))?'':(/第?\d+窟/.test(r.side||'')&&r.g==='D'?'莫高窟':'');
 r.lookup=S.fields(r.id,[r.id,r.name,r.title,r.side,extra,r.terms,r.terms,locationTag].join('|'),
 [phrase,r.idea,r.note,label(r),r.p?'第'+r.p+'页':'',r.block,medium,related].join('|'),r.p?r.s:'');
}
function options(){
 const vals=mode==='recent'?batches.map(k=>[k,k==='纹样图鉴'?'敦煌经典纹样图鉴':k]):mode==='pages'?volumes.map(v=>[v.id,v.title]):Object.entries(group).filter(([k])=>mode==='vectors'?['AI','EPS'].includes(k):!['AI','EPS','PDF'].includes(k));
 sel.innerHTML='<option value="">'+(mode==='recent'?'全部新增':mode==='pages'?'全部图书':'全部目录')+'</option>'+vals.map(([k,t])=>'<option value="'+k+'">'+esc(t)+'</option>').join('');
 $('filterbox').hidden=!['images','vectors','pages','recent'].includes(mode);
 $('stylebox').hidden=!['images','vectors','recent'].includes(mode);
 style.value=mode==='recent'?'rep':'all';style.options[1].hidden=!['images','recent'].includes(mode);
 style.options[0].textContent=mode==='recent'?'逐个文件':'逐张';
}
function switchMode(t,clear=false){
 mode=t;if(clear)q.value='';options();document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===t)));
}
function update(){
 const raw=q.value.trim();
 query=S.prepare(raw,$('literal').checked);terms=query.keys;start=0;
 const targetId=/^[A-Za-z]+\d*[-_]?\d{3}(?:[_-]?\d{3})?$/.test(raw)?raw.toLowerCase().replace(/[-_]/g,''):'';
 if(location.protocol==='https:'||location.protocol==='http:'){
   const u=new URL(location.href);
   if(raw)u.searchParams.set('q',raw);else u.searchParams.delete('q');
   if(mode==='recent')u.searchParams.set('tab','recent');else u.searchParams.delete('tab');
   if(mode==='recent'&&sel.value)u.searchParams.set('batch',sel.value);else u.searchParams.delete('batch');
   if(u.href!==location.href)history.replaceState(history.state,'',u);
 }
 if(!query.hare)onlyHares=false;
 seenHares=0;totalHit=0;
 let source=({recent,picks,images,vectors,books:records.filter(r=>r.g==='PDF'),pages})[mode]||[...records,...pages];
 if(mode==='recent'&&(terms.length||sel.value==='纹样图鉴'))source=source.concat(newPages);
 if(sel.value)source=source.filter(r=>mode==='recent'?r.batch===sel.value:r.g===sel.value);
 $('stylebox').hidden=!['images','vectors','recent'].includes(mode)||mode==='recent'&&sel.value==='纹样图鉴';
 if(style.value==='rep'&&!(mode==='recent'&&terms.length))source=source.filter(r=>r.representative||r.p);
 if(style.value==='distinct')source=source.filter(r=>!r.dup);
 $('pbox').hidden=!(mode==='pages'&&sel.value);
 if(!$('pbox').hidden)$('number').max=books[sel.value].count;
 const boost=r=>r.clouds&&terms.some(t=>t.includes('云'))?42:isPick(r)?24:r.p&&r.title?16:r.g==='PDF'?12:r.rep===r.id?6:0;
 if(terms.length){
   all=[];
   for(const r of source){
     if(query.hare&&r.hares&&r.g==='PDF-033'&&terms.some(t=>/^\d{2,3}窟?$/.test(t)&&!r.visual.includes(t.replace('窟','')+'窟')))continue;
     const score=S.score(r.lookup,query);
     if(score<0)continue;
     r.score=score+boost(r)-(r.dup?8:0);
     if(r.g==='PDF'&&query.phrase.includes('图鉴'))r.score+=50;
     if(query.hare&&r.hares){seenHares++;r.score+=300+3*r.hares}
     all.push(r);
   }
   if(mode!=='pages'||!sel.value)all.sort((a,b)=>b.score-a.score);
   if(targetId&&all.some(r=>r.id.toLowerCase().replace(/[-_]/g,'')===targetId)){
     all=all.filter(r=>r.id.toLowerCase().replace(/[-_]/g,'')===targetId);
   }
   if(mode==='all'||mode==='recent'&&style.value==='rep'){
     const shown=new Set();
     all=all.filter(r=>{
       if(!r.batch||!r.rep)return true;
       if(shown.has(r.rep))return false;
       shown.add(r.rep);return true;
     });
   }
   totalHit=all.length;
   if(!seenHares)onlyHares=false;
   if(onlyHares)all=all.filter(r=>r.hares);
 }else if(mode==='all'){
   all=[...picks,...records.filter(r=>!isPick(r)),...pages];
 }else all=source;
 paint();
}
function display(r){
 let meta=r.p?'文件第 '+r.p+' 页':r.id;
 let msg=r.p?r.title&&r.s?r.s.slice(0,52):'':r.g==='PDF'?r.note+(r.dup?' · 相同副本':''):isPick(r)?r.idea:(r.block!==r.id?'同组 · '+r.block:r.name);
 if(r.batch&&!r.p&&r.g!=='PDF')msg=r.batch==='石窟线描'?r.desc:r.desc.split(' · ').at(-1)+' · 比较素材';
 if(r.p&&terms.length){
   const pos=Math.min(...terms.map(t=>r.s.toLowerCase().indexOf(t)).filter(i=>i>=0));
   if(isFinite(pos))msg=r.s.slice(Math.max(0,pos-14),pos+34);
 }
 const useDetail=query.hare&&r.p&&r.detail;
 if(query.hare&&r.hares)msg=useDetail?(r.id==='PDF-013_230'?'栏楯局部':'井心局部')+' · 点开可对照整页':r.g==='D'?'整理图 · 点开可对照井心':r.g==='Z'?'图案素材 · 窟号待核':'壁画照片 · 可对照图版';
 else if(query.hare&&r.p)msg='相关书页 · '+(msg||r.s.slice(0,36)||'见图注');
 return '<button class="plate" data-id="'+r.id+'"><span class="mount"><img loading="lazy" decoding="async" alt="" src="'+(useDetail?r.detail:thumb(r))+'"></span><span class="meta"><em>'+esc(meta)+'</em>'+esc(label(r))+'</span><b>'+esc(query.hare&&r.hares?r.visual:desc(r))+'</b><span class="note">'+esc(msg)+'</span></button>';
}
function paint(){
 $('results').innerHTML=all.slice(start,start+per).map(display).join('');
 $('empty').hidden=!!all.length;
 $('matchTools').hidden=!terms.length;
 $('hares').hidden=!seenHares;
 $('hares').textContent=onlyHares?'全部匹配（'+totalHit+'）':'只看已核三兔图（'+seenHares+'）';
 $('hares').setAttribute('aria-pressed',onlyHares);
 $('tips').replaceChildren();
 if(!all.length){
   const trial=[...new Set([...S.hints(query.phrase),...terms.filter(t=>t!==query.phrase)])].slice(0,5);
   for(const t of trial){
     const a=document.createElement('button');a.className='plain';a.textContent='搜「'+t+'」';
     a.onclick=()=>{q.value=t;$('literal').checked=false;newTab('all')};$('tips').append(a);
   }
 }
 const msg=mode==='all'&&!terms.length?'含 '+picks.length+' 张精选，支持跨书页检索。':mode==='pages'?'页码按 PDF 文件计。检索词来自文字识别，供定位。':mode==='books'?'书目含 3 份重复副本。选书后可逐页查看。':mode==='picks'?'打开图片查看出处、关联图像和创作联想。':(warnings[sel.value]||'描述按相邻画面分组，点图可看原文件名。');
 const recentHelp=sel.value==='纹样图鉴'?'含书目和 352 页预览，页码按文件计。':sel.value==='石窟线描'?'含莫高窟、克孜尔等地线描，点开可对照其他格式。':sel.value?'年代按素材包目录标记，仅作纹样比较。':'本次收录 7,400 个文件。跨朝代纹样供比较，点开可查看关联版本。';
 const help=!terms.length?(mode==='recent'?recentHelp:msg):query.exact?'按原词查找':seenHares&&!onlyHares?'已核对的三兔图排在前面':onlyHares?'图录与书页可能收录同一幅画':terms.length>1?'同时匹配「'+terms.join('」「')+'」':'优先显示题名与图注匹配项';
 $('count').innerHTML='<b>'+all.length.toLocaleString()+' 项</b>　'+esc(help)+(terms.some(t=>t.includes('云'))?'　<a href="clouds/index.html">查看云专题的 30 张图例</a>':'');
 $('pager').innerHTML=all.length>per?'<button class="btn outline" id="before">上一页</button><span>'+(1+start/per)+' / '+Math.ceil(all.length/per)+'</span><button class="btn outline" id="after">下一页</button>':'';
 if($('before')){
   $('before').disabled=!start;$('after').disabled=start+per>=all.length;
   for(const [id,n] of [['before',-1],['after',1]])$(id).onclick=()=>{start+=n*per;paint();window.scrollTo(0,0);$('results').querySelector('button')?.focus({preventScroll:true})};
 }
}
function newTab(t,clear=false){switchMode(t,clear);update()}
for(const btn of document.querySelectorAll('[data-tab]'))btn.onclick=()=>newTab(btn.dataset.tab,btn.dataset.tab==='picks');
function reset(){clearTimeout(timer);onlyHares=false;$('literal').checked=false;newTab('all',true);q.focus()}
$('hares').onclick=()=>{onlyHares=!onlyHares;update()};
$('literal').onchange=()=>{onlyHares=false;update()};
$('reset').onclick=reset;$('broaden').onclick=e=>{e.preventDefault();newTab('all')};
sel.onchange=()=>{$('number').value=1;update()};style.onchange=update;
let timer;
q.oncompositionstart=()=>{hold=true};q.oncompositionend=()=>{hold=false;search()};
function search(){if(hold)return;clearTimeout(timer);onlyHares=false;timer=setTimeout(()=>{if(mode==='picks')switchMode('all');update()},110)}
q.oninput=search;
q.onkeydown=e=>{if(e.key==='Enter'&&!hold&&!e.isComposing){clearTimeout(timer);if(mode==='picks')switchMode('all');update()}};
$('go').onclick=()=>{let i=$('number');if(i.reportValidity()&&sel.value)show(sel.value+'_'+String(Math.min(+i.max,Math.max(1,+i.value))).padStart(3,'0'))};
$('number').onkeydown=e=>{if(e.key==='Enter')$('go').click()};
function ref(k){
 const r=get(k);return '<button data-related="'+k+'" title="'+esc(desc(r))+'"><img src="'+thumb(r)+'" alt="">'+esc(k)+'</button>';
}
function bookGo(k,number=1){
 pop.close();switchMode('pages',true);sel.value=k;update();start=per*Math.floor((number-1)/per);paint();$('number').value=number;window.scrollTo(0,0)
}
function show(k,follow=false){
 const r=get(k);if(!r)return;
 if(follow)trail.push(active);else trail=[];
 active=k;
 const v=r.p?books[r.g]:r.g==='PDF'?books[r.dup||k]:null;
 const pdfPage=!!r.p;
 const path=location.protocol==='file:'?k:direct(r);
 const focus=$('focuspic');
 focus.src=dest(r);focus.alt=desc(r);
 $('topline').textContent=r.p?'第 '+r.p+' / '+v.count+' 页':k+' · '+label(r);
 $('back').hidden=!trail.length;
 const links=r.clouds?'<div class="cloudlinks"><span>敦煌的云</span>'+r.clouds.map(([no,name])=>'<a href="clouds/index.html#'+no+'">'+esc(name)+'</a>').join('')+'</div>':'';
 const source=r.src&&get(r.src),link=source&&r.g!=='PDF'?'<button class="source" data-related="'+source.id+'"><img src="'+thumb(source)+'" alt=""><div><span class="type">对照书页</span><span>'+esc(pageRef(source))+'　›</span></div></button>':'';
 let intro=pdfPage?r.title:r.desc;
 let caution=!r.p&&r.g!=='PDF'&&r.block!==r.id?'同组描述　'+r.block+'，代表图 '+r.rep:'';
 let more=(r.note||'')+(r.side?'　'+r.side:'');
 if(!r.p&&r.g!=='PDF')more+=(warnings[r.g]?'　'+warnings[r.g]:'');
 if(r.dup)more+='　与 '+r.dup+' 内容完全相同。';
 let ll=r.refs.slice();if(!r.p&&r.rep!==k&&!ll.includes(r.rep))ll.unshift(r.rep);
 if(r.p&&['PDF-013_165','PDF-009_129'].includes(k))ll.push(r.g+'_'+String(r.p+1).padStart(3,'0'));
 info.innerHTML='<h2 id="heading">'+esc(r.p?v.title:r.title||r.name)+'</h2>'+
   '<p class="type">'+esc(r.p?'PDF 文件第 '+r.p+' 页':(r.title?r.name+'　':'')+(r.size?r.size+' px　':'')+(r.bytes/1048576).toFixed(2)+' MB')+'</p>'+
   '<div class="actions"><a class="btn" href="'+dest(r)+'" target="_blank" rel="noopener">'+(r.large?'单独看大图':'单独看预览')+'</a>'+
   (v?'<button class="btn outline" id="inbook">浏览本书</button>':'')+'<button class="plain" id="copy">'+(location.protocol==='file:'?'复制编号':'复制本图链接')+'</button></div>'+links+
   (caution?'<p class="type">'+esc(caution)+'</p>':'')+
   (intro?'<p>'+esc(intro)+'</p>':'')+link+
   (r.idea?'<p><span class="type">创作联想</span><br>'+esc(r.idea)+'</p>':'')+
   (ll.length&&r.batch&&!r.p&&r.g!=='PDF'?'<p class="type">关联版本　'+ll.map(i=>get(i).name.split('.').pop().toUpperCase()).join(' · ')+'</p>':'')+
   (ll.length?'<div class="related">'+ll.map(ref).join('')+'</div>':'')+
   (more?'<p class="note">'+esc(more)+'</p>':'')+
   (r.s?'<details><summary>书页检索词（文字识别，供定位）</summary><p>'+esc(r.s)+'</p></details>':'')+
   '<p class="path">'+esc(location.protocol==='file:'?k:direct(r))+'</p>';
 if(r.detail){
   const toggle=document.createElement('button'),original=focus.getAttribute('src');
   let zoomed=false;
   toggle.className='btn outline';toggle.id='detailToggle';
   const swap=flag=>{
     zoomed=flag;focus.src=zoomed?r.detail:original;
     toggle.textContent=zoomed?(r.p?'看整页':'看全图'):'看三兔局部';
     toggle.setAttribute('aria-pressed',zoomed);
   };
   toggle.onclick=()=>swap(!zoomed);
   info.querySelector('.actions').prepend(toggle);swap(Boolean(query.hare&&r.p));
   if(['PDF-013_161','PDF-013_174','PDF-014_113','PDF-014_175'].includes(k)){
     const n=document.createElement('p');n.className='note';n.textContent='井心细节较模糊，三兔题材据原书图注。';
     toggle.parentElement.after(n)
   }
 }
 if(v)$('inbook').onclick=()=>bookGo(v.id,r.p||1);
 $('copy').onclick=async()=>{try{await navigator.clipboard.writeText(path);$('copy').textContent='已复制'}catch{const range=document.createRange();range.selectNodeContents(info.querySelector('.path'));let s=getSelection();s.removeAllRanges();s.addRange(range);$('copy').textContent='已选中，按 Ctrl+C'}};
 $('prev').disabled=!adjacent(-1);$('next').disabled=!adjacent(1);
 const opening=!pop.open;
 if(opening)pop.showModal();
 if(location.hash!=='#'+k)history[opening?'pushState':'replaceState'](opening?{atlasDialog:true}:history.state,'','#'+k);
 info.scrollTop=0;pop.scrollTop=0;
}
function adjacent(delta){
 const r=get(active);
 if(r.p){const j=r.p+delta;return j>=1&&j<=books[r.g].count?r.g+'_'+String(j).padStart(3,'0'):null}
 const i=all.indexOf(r);
 if(i>=0&&!trail.length)return all[i+delta]?.id;
 const groupRows=records.filter(y=>y.g===r.g);
 return groupRows[groupRows.indexOf(r)+delta]?.id;
}
function turn(d){const k=adjacent(d);if(k){const old=trail;show(k);trail=old;$('back').hidden=!trail.length;$('prev').disabled=!adjacent(-1);$('next').disabled=!adjacent(1)}}
$('back').onclick=()=>{const old=trail,k=old.pop();show(k);trail=old;$('back').hidden=!trail.length};
$('close').onclick=()=>pop.close();$('prev').onclick=()=>turn(-1);$('next').onclick=()=>turn(1);
$('results').onclick=e=>{const el=e.target.closest('[data-id]');if(el)show(el.dataset.id)};
info.onclick=e=>{const el=e.target.closest('[data-related]');if(el)show(el.dataset.related,true)};
pop.onkeydown=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();turn(e.key==='ArrowRight'?1:-1)}};
pop.onclick=e=>{if(e.target===pop)pop.close()};
q.value=(q.value||new URLSearchParams(location.search).get('q')||'').slice(0,100);
const init=new URLSearchParams(location.search);
switchMode(init.get('tab')==='recent'?'recent':'all');
if(mode==='recent'&&batches.includes(init.get('batch')))sel.value=init.get('batch');
update();
function syncItem(){
 const id=location.hash.slice(1);
 if(get(id))show(id);else if(pop.open)pop.close();
}
pop.addEventListener('close',()=>{
 if(!get(location.hash.slice(1)))return;
 if(history.state?.atlasDialog)history.back();
 else history.replaceState(null,'',location.href.split('#')[0]);
});
window.addEventListener('hashchange',syncItem);
syncItem();

document.getElementById('boot')?.remove();
