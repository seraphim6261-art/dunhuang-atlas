'use strict';
const $=id=>document.getElementById(id), {records,pages,group,volumes,warnings}=DB;
const esc=x=>String(x??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const byId=new Map([...records,...pages].map(r=>[r.id,r])), get=k=>byId.get(k), books=Object.fromEntries(volumes.map(v=>[v.id,v]));
const picks=DB.picks.map(get),images=records.filter(r=>!['AI','EPS','PDF'].includes(r.g)),vectors=records.filter(r=>['AI','EPS'].includes(r.g));
const norm=s=>String(s).normalize('NFKC').toLowerCase().replace(/\s/g,'').replace(/(?:第)?0*(\d{1,3})窟/g,'$1窟').replaceAll('伽陵频迦','迦陵频伽').replace(/([0-9]+)号洞窟/g,'$1窟');
const thumb=r=>'预览/'+(r.g==='PDF'?r.src:r.id)+'.webp';
const dest=r=>r.large||thumb(r);
const direct=r=>location.href.split('#')[0]+'#'+r.id;
const pageRef=r=>books[r.g].title+' · 第 '+r.p+' 页';
const isPick=r=>DB.picks.includes(r.id);
const label=r=>r.p?books[r.g].title:group[r.g];
const desc=r=>r.title||r.desc||(r.s?'检索词 · '+r.s.slice(0,36):'图版或无文字页');
let all=[],per=48,start=0,mode='all',active,trail=[],terms=[],subset=[],pagecache=[],hold=false;
const kinds={all:'全库',picks:'精选图',images:'图像',vectors:'矢量',books:'书目',pages:'书页'};
const sel=$('filter'),q=$('q'),style=$('style'),pop=$('pop'),info=$('info');
for(const r of [...records,...pages]){
 let extra=r.g.startsWith('M')?'莫高窟'+r.g.slice(1)+'窟':'';
 if(['M290-227','M014-037','M009-113','M085-037','M112-135','M428-132','PDF-019_215'].includes(r.id))extra+=' 神兽 瑞兽 造型 藏兽';
 if(['M085-193','M085-194','PDF-023_141'].includes(r.id))extra+=' 铜镜心愿铺 镜子 道具';
 if(['M428-129','M428-131','G-044','D-067'].includes(r.id))extra+=' 双人 合作 解谜 机关';
 if(['M112-113','M112-004','M154-058'].includes(r.id))extra+=' 初遇 信任 等待 靠近';
 if(!r.p && r.src && get(r.src).title)extra+=' '+get(r.src).title;
 r.primary=norm([r.id,r.name,r.title,r.side,extra,r.terms].join('|'));
 r.more=norm([r.desc,r.idea,r.note,label(r),r.p?'第'+r.p+'页':'',r.terms,r.block].join('|'));
 r.text=r.p?norm(r.s):'';
}
function options(){
 const vals=mode==='pages'?volumes.map(v=>[v.id,v.title]):Object.entries(group).filter(([k])=>mode==='vectors'?['AI','EPS'].includes(k):!['AI','EPS','PDF'].includes(k));
 sel.innerHTML='<option value="">'+(mode==='pages'?'全部图书':'全部目录')+'</option>'+vals.map(([k,t])=>'<option value="'+k+'">'+esc(t)+'</option>').join('');
 $('filterbox').hidden=!['images','vectors','pages'].includes(mode);
 $('stylebox').hidden=!['images','vectors'].includes(mode);
 style.value='all';$('style').options[1].hidden=mode!=='images';
}
function switchMode(t,clear=false){
 mode=t;if(clear)q.value='';options();document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===t)));
}
function update(){
 terms=q.value.trim().split(/[\s，、,]+/).map(norm).filter(Boolean);start=0;
 let source=({picks,images,vectors,books:records.filter(r=>r.g==='PDF'),pages})[mode]||[...records,...pages];
 if(sel.value)source=source.filter(r=>r.g===sel.value);
 if(style.value==='rep')source=source.filter(r=>r.representative);
 if(style.value==='distinct')source=source.filter(r=>!r.dup);
 $('pbox').hidden=!(mode==='pages'&&sel.value);
 if(!$('pbox').hidden)$('number').max=books[sel.value].count;
 const boost=r=>r.clouds&&terms.some(t=>t.includes('云'))?42:isPick(r)?24:r.p&&r.title?16:r.g==='PDF'?12:r.rep===r.id?6:0;
 if(terms.length){
   all=[];
   for(const r of source){
     let s=boost(r),ok=true;
     for(const t of terms){
       if(r.primary.includes(t))s+=60;
       else if(r.more.includes(t))s+=34;
       else if(r.text.includes(t))s+=4;
       else {ok=false;break}
     }
     if(ok){r.score=s-(r.dup?8:0);all.push(r)}
   }
   if(mode!=='pages'||!sel.value)all.sort((a,b)=>b.score-a.score);
 }else if(mode==='all'){
   all=[...picks,...records.filter(r=>!isPick(r)),...pages];
 }else all=source;
 paint();
}
function display(r){
 let meta=r.p?'文件第 '+r.p+' 页':r.id;
 let msg=r.p?r.title&&r.s?r.s.slice(0,52):'':r.g==='PDF'?r.note+(r.dup?' · 相同副本':''):isPick(r)?r.idea:(r.block!==r.id?'同组 · '+r.block:r.name);
 if(r.p&&terms.length){
   const pos=Math.min(...terms.map(t=>r.s.toLowerCase().indexOf(t)).filter(i=>i>=0));
   if(isFinite(pos))msg=r.s.slice(Math.max(0,pos-14),pos+34);
 }
 return '<button class="plate" data-id="'+r.id+'"><span class="mount"><img loading="lazy" decoding="async" alt="" src="'+thumb(r)+'"></span><span class="meta"><em>'+esc(meta)+'</em>'+esc(label(r))+'</span><b>'+esc(desc(r))+'</b><span class="note">'+esc(msg)+'</span></button>';
}
function paint(){
 $('results').innerHTML=all.slice(start,start+per).map(display).join('');
 $('empty').hidden=!!all.length;
 const msg=mode==='all'&&!terms.length?'含 '+picks.length+' 张精选，支持跨书页检索。':mode==='pages'?'页码按 PDF 文件计。检索词来自文字识别，供定位。':mode==='books'?'书目含 3 份重复副本。选书后可逐页查看。':mode==='picks'?'打开图片查看出处、关联图像和创作联想。':(warnings[sel.value]||'描述按相邻画面分组，点图可看原文件名。');
 $('count').innerHTML='<b>'+all.length.toLocaleString()+' 项</b>　'+esc(msg)+(terms.some(t=>t.includes('云'))?'　<a href="clouds/index.html">查看云专题的 30 张图例</a>':'');
 $('pager').innerHTML=all.length>per?'<button class="btn outline" id="before">上一页</button><span>'+(1+start/per)+' / '+Math.ceil(all.length/per)+'</span><button class="btn outline" id="after">下一页</button>':'';
 if($('before')){
   $('before').disabled=!start;$('after').disabled=start+per>=all.length;
   for(const [id,n] of [['before',-1],['after',1]])$(id).onclick=()=>{start+=n*per;paint();window.scrollTo(0,0);$('results').querySelector('button')?.focus({preventScroll:true})};
 }
}
function newTab(t,clear=false){switchMode(t,clear);update()}
for(const btn of document.querySelectorAll('[data-tab]'))btn.onclick=()=>newTab(btn.dataset.tab,btn.dataset.tab==='picks');
function reset(){newTab('all',true);q.focus()}
$('reset').onclick=reset;$('broaden').onclick=e=>{e.preventDefault();newTab('all')};
sel.onchange=()=>{$('number').value=1;update()};style.onchange=update;
let timer;
q.oncompositionstart=()=>{hold=true};q.oncompositionend=()=>{hold=false;search()};
function search(){if(hold)return;clearTimeout(timer);timer=setTimeout(()=>{if(mode==='picks')switchMode('all');update()},110)}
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
   (ll.length?'<div class="related">'+ll.map(ref).join('')+'</div>':'')+
   (more?'<p class="note">'+esc(more)+'</p>':'')+
   (r.s?'<details><summary>书页检索词（文字识别，供定位）</summary><p>'+esc(r.s)+'</p></details>':'')+
   '<p class="path">'+esc(location.protocol==='file:'?k:direct(r))+'</p>';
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
newTab('all');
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
