const speeds=[0.5,0.75,1,1.2];
const time=value=>{const n=Math.max(0,Math.floor(Number(value)||0));return `${Math.floor(n/60)}:${String(n%60).padStart(2,'0')}`;};

export function createPlaybackControls(video){
 return {
  async toggle(){
   if(!video.paused){video.pause();return true;}
   if(video.ended)video.currentTime=0;
   try{await video.play();return true;}catch{return false;}
  },
  seek(seconds){
   if(!Number.isFinite(video.duration)||video.duration<=0||!Number.isFinite(seconds))return false;
   video.currentTime=Math.max(0,Math.min(video.duration,seconds));return true;
  },
  speed(value){if(!speeds.includes(value))return false;video.playbackRate=value;return true;}
 };
}

export function renderVideoControls({title,esc,icon}){
 return `<div class="movie-controls" hidden>
  <div class="movie-toolbar"><button data-action="close" aria-label="返回">${icon('chevron')}</button><strong>${esc(title)}</strong><button data-action="screen-off" aria-label="只听声音">${icon('headphones')}</button><button data-player="settings" aria-label="播放设置" aria-expanded="false"><span aria-hidden="true">•••</span></button></div>
  <div class="movie-settings" hidden><label>播放速度<select data-player="speed" aria-label="播放速度">${speeds.map(s=>`<option value="${s}" ${s===1?'selected':''}>${s===1?'正常':s+' 倍'}</option>`).join('')}</select></label><p>完整原声 · 标清</p></div>
  <div class="movie-controlbar"><button data-player="toggle" aria-label="播放">${icon('play')}</button><span class="movie-time" data-player="elapsed">0:00</span><input data-player="seek" type="range" min="0" max="1" step="0.1" value="0" aria-label="播放进度" disabled><span class="movie-time" data-player="duration">0:00</span><button data-player="fullscreen" aria-label="全屏"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6"/></svg></button></div>
 </div>`;
}

export function mountVideoControls(stage,{icon,onError=()=>{}}){
 const video=stage.querySelector('video'),root=stage.querySelector('.movie-controls');
 const get=name=>root.querySelector(`[data-player="${name}"]`);
 const controls=createPlaybackControls(video),seek=get('seek'),toggle=get('toggle');
 const settings=root.querySelector('.movie-settings'),listeners=[];
 const on=(target,type,fn)=>{target.addEventListener(type,fn);listeners.push(()=>target.removeEventListener(type,fn));};
 function update(){
  const duration=Number.isFinite(video.duration)?video.duration:0;
  seek.max=String(duration||1);seek.disabled=!duration;seek.value=String(video.currentTime||0);
  seek.style.setProperty('--watched',`${duration?video.currentTime/duration*100:0}%`);
  seek.setAttribute('aria-valuetext',`${time(video.currentTime)} / ${time(duration)}`);
  get('elapsed').textContent=time(video.currentTime);get('duration').textContent=time(duration);
  toggle.innerHTML=icon(video.paused?'play':'pause');toggle.setAttribute('aria-label',video.paused?'播放':'暂停');
  get('speed').value=String(video.playbackRate);
  const audioToggle=stage.querySelector('#audio-toggle');if(audioToggle)audioToggle.textContent=video.paused?'继续播放':'暂停声音';
 }
 async function play(){if(!await controls.toggle())onError('请再点一次播放，允许浏览器发声。');update();}
 on(toggle,'click',play);on(video,'click',play);
 on(seek,'input',()=>{controls.seek(Number(seek.value));update();});
 on(get('speed'),'change',event=>{controls.speed(Number(event.target.value));update();});
 on(get('settings'),'click',()=>{settings.hidden=!settings.hidden;get('settings').setAttribute('aria-expanded',String(!settings.hidden));});
 on(get('fullscreen'),'click',async()=>{
  try{
   if(stage.ownerDocument.fullscreenElement)await stage.ownerDocument.exitFullscreen();
   else if(stage.requestFullscreen)await stage.requestFullscreen();
   else if(video.webkitEnterFullscreen)video.webkitEnterFullscreen();
   else onError('当前浏览器不支持全屏，可横屏观看。');
  }catch{onError('未能进入全屏，请重试或横屏观看。');}
 });
 on(video,'keydown',event=>{
  if(event.key===' '){event.preventDefault();play();}
  else if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();controls.seek(video.currentTime+(event.key==='ArrowLeft'?-5:5));update();}
 });
 for(const type of ['loadedmetadata','timeupdate','durationchange','play','pause','ended','ratechange','seeked'])on(video,type,update);
 on(stage.ownerDocument,'fullscreenchange',()=>get('fullscreen').setAttribute('aria-label',stage.ownerDocument.fullscreenElement?'退出全屏':'全屏'));
 video.tabIndex=0;video.setAttribute('aria-label','动画画面，空格播放或暂停，左右键快进或快退');
 update();video.controls=false;root.hidden=false;stage.classList.add('custom-player');
 return ()=>{listeners.forEach(remove=>remove());};
}
