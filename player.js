const $ = id => document.getElementById(id);
const variants = ['wan','aeon','lite'];
const directions = ['all','right','left','in','out'];
const labels = {
  quality:['原始码率','Original files'],
  title:['运镜对比','Camera control'],method:['实验说明','Study notes'],share:['分享场景','Share scene'],
  inputs:['查看输入','View inputs'],hide:['收起输入','Hide inputs'],source:['原版提示词','Original prompt'],
  alternative:['引导与蒸馏的场景提示词','Scene prompt for guidance and distillation'],
  control:['额外运镜指令','Camera command'],library:['场景库','Scene library'],
  footer:['AI 生成视频 · 20 个开发场景 · 包含失败样例','AI-generated clips · 20 development scenes · Includes failure cases'],
  all:['全部','All'],right:['右移','Right'],left:['左移','Left'],in:['前推','Push in'],out:['后拉','Pull back'],
  wan:['Wan 原版','Wan original'],aeon:['AEON 四维引导','AEON 4D guidance'],lite:['轻量蒸馏','Distilled adapter'],
  wanNote:['完整提示词直接生成','Full prompt, no adapter'],
  aeonNote:['去噪中调用 AEON，按深度调整视角','AEON projection during denoising'],
  liteNote:['72.7 万参数，推理时无需 AEON','727k parameters, no AEON at inference'],
  toggle:['同步播放或暂停','Play or pause all'],prev:['上一个场景','Previous scene'],next:['下一个场景','Next scene'],
  back:['上一帧','Previous frame'],ahead:['下一帧','Next frame'],speed:['播放速度','Playback speed'],
  timeline:['帧位置','Frame position'],close:['关闭','Close'],open:['打开原始视频','Open original MP4'],
  copied:['已复制当前场景链接','Scene link copied'],loading:['正在加载三段视频…','Loading all three clips…'],
  error:['视频加载失败。点击各画面右上角的箭头可直接打开原片。','A clip failed to load. Use the arrows on the videos to view the original MP4 files.'],
  blocked:['点击播放键同步观看','Press play to start the comparison']
};
const notes=[
 `<h2>怎样看这组对比</h2>
 <p>20 个开发场景，四种运镜各 5 个。每组使用相同的场景描述、随机种子、负面提示词和 30 步采样。每段 81 帧，以 16 fps 播放。三路均由 Wan 2.1 T2V 1.3B 生成。</p>
 <p><strong>Wan 原版</strong> 直接接收包含运镜要求的完整文字。两种改进方案将运镜拆成显式指令，给生成器固定机位提示及主体描述。横移目标约为画宽的 20%，前推与后拉的对数尺度变化目标为 ±0.30。</p>
 <p><strong>AEON 四维引导</strong> 在第 13 次去噪预测时恢复场景，用高斯的时间可见性和深度重投影，再由 Wan 补全画面。<strong>轻量蒸馏</strong> 用深度预测与潜变量修正两个模块完成运镜，共 727,009 个参数。</p>
 <p>这些片段用于选择方法。原版与两种方案使用的 GPU 型号也有差异。请一起看前后景视差、构图裁切和主体动作。比如溪边的熊在结尾离开了部分画面。三路比较展示整体效果，单独的四维动态贡献仍需消融验证。</p>
 <p>默认播放原分辨率、原帧率的压缩预览。勾选「原始码率」对比纹理细节。空格播放或暂停，← / → 逐帧查看。右上角箭头可打开原片。</p>`,
 `<h2>About this comparison</h2>
 <p>20 development scenes, five per direction. Each triplet shares the scene description, seed, negative prompt and 30 sampling steps. All clips use Wan 2.1 T2V 1.3B at 832 × 480, 81 frames and 16 fps.</p>
 <p><strong>Wan original</strong> receives the full text including camera motion. Both variants use a locked-camera prefix with the scene text and an explicit camera command. Targets are about 20% of the frame width for lateral moves or ±0.30 log scale for push and pull.</p>
 <p><strong>AEON 4D guidance</strong> reconstructs the scene at prediction 13, using temporal visibility and depth to project the new view before Wan finishes denoising. <strong>Distilled adapter</strong> estimates relative depth and corrects the latent warp using two small networks with 727,009 parameters in total.</p>
 <p>These clips informed method selection. The original and the variants also ran on different GPU models. Inspect parallax, cropping and subject motion. The bear leaves part of the frame near the end. Isolating 4D motion from other changes requires separate ablations.</p>
 <p>Playback starts with compressed previews at the original resolution and frame rate. Select Original files to inspect fine details. Space plays or pauses all three clips. The left and right arrow keys step through frames. The top-right arrow opens the source MP4.</p>`
];
let lang=location.hash.endsWith('/en')?1:0;
const t=k=>labels[k][lang];
let scene=scenes.find(s=>s.id===location.hash.slice(1).split('/')[0])||scenes[0];
let filter='all',frame=0,playing=false,wantsPlay=true,version=0,loadTimer,toastTimer;
const icon=(name,angle=0)=>'<svg aria-hidden="true" style="transform:rotate('+angle+'deg)"><use href="#'+name+'"/></svg>';
const arrow=move=>icon('arrow',({right:0,left:180,in:-90,out:90})[move]);
const videos=variants.map(k=>{
 const el=document.createElement('article');
 el.className='panel';
 el.innerHTML='<div class="label"><span class="model" data-t="'+k+'"></span><a target="_blank" rel="noopener">'+icon('external')+'</a></div><video playsinline muted preload="auto"></video><div class="note" data-t="'+k+'Note"></div>';
 $('players').append(el);
 const v=el.querySelector('video');
 v.muted=true;
 v.onclick=toggle;
 v.oncanplay=resume;
 v.onwaiting=()=>{if(playing && !v.seeking && v.readyState<3) pause(true)};
 v.onerror=()=>recover(v);
 v.onended=()=>{if(playing){pause(true);seek(0);resume()}};
 return v;
});
function recover(v){
 if(!v.dataset.retried){
  const link=new URL(v.src);
  link.searchParams.set('retry','1');
  v.dataset.retried='1';
  v.src=link.href;
  v.load();
  v.playbackRate=+$('speed').value;
 }else if(v.error){
  pause();$('status').textContent=t('error');
 }
}
function playIcon(){
 $('toggle').innerHTML=icon(wantsPlay?'pause-icon':'play-icon');
}
function pause(buffering=false){
 playing=false;wantsPlay=buffering;version++;
 videos.forEach(v=>v.pause());
 clearTimeout(loadTimer);
 if(buffering) loadTimer=setTimeout(()=>{
  if(!wantsPlay||playing)return;
  $('status').textContent=t('loading');
  loadTimer=setTimeout(()=>{
   if(!wantsPlay||playing)return;
   for(const v of videos)if(v.readyState<3&&v.currentTime===0)recover(v);
   resume();
  },12000);
 },750);
 else if($('status').textContent!==t('error')) $('status').textContent='';
 playIcon();
}
function resume(){
 if(!wantsPlay||playing||videos.some(v=>v.readyState<3))return;
 playing=true;
 const run=++version;
 clearTimeout(loadTimer);
 $('status').textContent='';
 Promise.all(videos.map(v=>v.play())).catch(()=>{
   if(run===version){pause();$('status').textContent=t('blocked')}
 });
 playIcon();
}
function toggle(){
 if(wantsPlay)pause();
 else {pause(true);resume()}
}
function showFrame(i){
 frame=Math.max(0,Math.min(80,i));
 $('frame').textContent=String(frame+1).padStart(2,'0')+' / 81';
 $('timeline').value=frame;
 $('timeline').style.setProperty('--pos',frame*1.25+'%');
}
function seek(i){
 showFrame(i);
 for(const v of videos)v.currentTime=frame/16;
}
function step(n){
 pause();seek(frame+n);
}
function tick(){
 if(playing){
  const time=videos[0].currentTime;
  showFrame(Math.floor(time*16));
  for(const v of videos.slice(1)){
   if(!v.seeking&&v.readyState>=2&&Math.abs(time-v.currentTime)>.105)v.currentTime=time;
  }
 }
 requestAnimationFrame(tick);
}
const visible=()=>scenes.filter(s=>filter==='all'||s.move===filter);
function display(){
 $('counter').textContent=String(scenes.indexOf(scene)+1).padStart(2,'0')+' / 20';
 $('name').textContent=scene.titles[lang];
 $('move').innerHTML=arrow(scene.move)+t(scene.move);
 $('info').textContent='832 × 480  ·  16 fps  ·  Seed '+scene.seed;
 $('source').textContent=scene.prompt;
 $('alternative').textContent=scene.input;
 $('control').textContent=t('control')+'  ·  '+t(scene.move);
 $('inputs').textContent=$('prompts').hidden?t('inputs')+' ＋':t('hide')+' −';
 document.title=scene.titles[lang]+' · Wan 1.3B × AEON';
 history.replaceState(null,'','#'+scene.id+(lang?'/en':''));
 document.querySelectorAll('.scene').forEach(b=>b.setAttribute('aria-current',b.dataset.id===scene.id?'true':'false'));
}
function load(s){
 pause(true);
 scene=s;
 $('status').textContent='';
 showFrame(0);
 variants.forEach((k,i)=>{
  const path='clips/'+s.id+'/'+k;
  const v=videos[i];
  v.poster=path+'.jpg';
  delete v.dataset.retried;
  v.src=($('original').checked?'clips/':'stream/')+s.id+'/'+k+'.mp4';
  v.parentElement.querySelector('a').href=path+'.mp4';
  v.load();v.playbackRate=+$('speed').value;
 });
 display();
}
function jump(n){
 const list=visible();
 load(list[(list.indexOf(scene)+n+list.length)%list.length]);
}
function gallery(){
 $('filters').replaceChildren(...directions.map(k=>{
  const b=document.createElement('button');
  b.textContent=t(k);
  b.setAttribute('aria-pressed',String(filter===k));
  b.onclick=()=>{filter=k;gallery();if(!visible().includes(scene))load(visible()[0])};
  return b;
 }));
 $('grid').replaceChildren(...visible().map(s=>{
  const b=document.createElement('button');
  b.className='scene';b.dataset.id=s.id;
  b.setAttribute('aria-label',s.titles[lang]+' · '+t(s.move));
  b.setAttribute('aria-current',String(s===scene));
  b.innerHTML='<img loading="lazy" alt="" src="clips/'+s.id+'/thumb.jpg"><b>'+String(scenes.indexOf(s)+1).padStart(2,'0')+'</b><span>'+s.titles[lang]+arrow(s.move)+'</span>';
  b.onclick=()=>{load(s);$('stage').scrollIntoView({block:'start'})};
  return b;
 }));
}
function translate(){
 document.documentElement.lang=lang?'en':'zh-CN';
 $('lang').textContent=lang?'中文':'EN';
 document.querySelectorAll('[data-t]').forEach(e=>e.textContent=t(e.dataset.t));
 for(const id of ['toggle','prev','next','back','ahead','speed','timeline','close','share']){
  $(id).title=t(id);$(id).setAttribute('aria-label',t(id));
 }
 videos.forEach((v,i)=>{
  const a=v.parentElement.querySelector('a');
  a.title=t('open')+' · '+t(variants[i]);
  a.setAttribute('aria-label',a.title);v.setAttribute('aria-label',t(variants[i]));
 });
 $('copy').innerHTML=notes[lang];
 gallery();display();
}
$('speed').onchange=()=>videos.forEach(v=>v.playbackRate=+$('speed').value);
$('original').onchange=()=>load(scene);
$('toggle').onclick=toggle;
$('back').onclick=()=>step(-1);
$('ahead').onclick=()=>step(1);
$('timeline').oninput=()=>{pause();seek(+$('timeline').value)};
$('prev').onclick=()=>jump(-1);
$('next').onclick=()=>jump(1);
$('inputs').onclick=()=>{$('prompts').hidden=!$('prompts').hidden;display()};
$('lang').onclick=()=>{lang=1-lang;translate()};
$('share').onclick=async()=>{
 try{
  await navigator.clipboard.writeText(location.href);
  clearTimeout(toastTimer);
  $('toast').textContent=t('copied');$('toast').hidden=false;
  toastTimer=setTimeout(()=>$('toast').hidden=true,2100);
 }catch{window.prompt(t('share'),location.href)}
};
$('about').onclick=$('details').onclick=()=>{pause();$('dialog').showModal()};
$('close').onclick=()=>$('dialog').close();
document.onkeydown=e=>{
 if($('dialog').open||['INPUT','SELECT','BUTTON','A'].includes(e.target.tagName)||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.key===' '){e.preventDefault();toggle()}
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}
};
window.onhashchange=()=>{
 const s=scenes.find(s=>s.id===location.hash.slice(1).split('/')[0]);
 if(s){filter='all';lang=location.hash.endsWith('/en')?1:0;load(s);translate()}
};
translate();load(scene);tick();
