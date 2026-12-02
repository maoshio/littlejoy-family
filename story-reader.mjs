import {createRecordedAudioPlayer} from './recorded-audio.mjs';

// A reader plays only the recordings supplied with a complete story.
export function mountStoryReader(root,{story,progress={},onProgress=()=>{},onActivity=()=>{},onFailure=()=>{},canPlay=()=>true,icon,formatTime}){
 const $=selector=>root.querySelector(selector);
 const audio=$('[data-story-audio]');
 let page=Math.max(0,Math.min(story.pages.length-1,progress.page||0));
 let language=progress.language==='zh'?'zh':'en';
 const positions={en:progress.fullEnded?0:progress.position||0,zh:progress.fullEndedZh?0:progress.positionZh||0};
 const duration=()=>language==='zh'?story.durationZh:story.duration;
 const report=patch=>onProgress({...patch,language});
 let mode=null,wanted=false,disposed=false,fullPosition=positions[language],seekListener=null,fullReady=false;
 const status=text=>{if(!disposed)$('[data-reader-status]').textContent=text;};
 function drawLanguage(){
  $('[data-audio-language]').value=language;
  $('[data-full-meta]').textContent=`${formatTime(duration())} · ${language==='zh'?story.narratorZh:story.narrator} 真人朗读`;
  $('[data-full-seek]').max=String(duration());
  $('[data-full-download]').href=language==='zh'?story.srcZh:story.src;
  $('[data-full-download]').download=`${story.sourceId}-${language}.mp3`;
 }
 function drawControls(){
  if(disposed)return;
  $('[data-reader="page-play"]').innerHTML=`${icon(wanted&&mode==='page'?'pause':'volume')}${wanted&&mode==='page'?'暂停朗读':'听这一页'}`;
  $('[data-reader="full-play"]').innerHTML=`${icon(wanted&&mode==='full'?'pause':'play')}${wanted&&mode==='full'?'暂停故事':fullPosition>0?'继续整本':'播放整本'}`;
 }
 const player=createRecordedAudioPlayer({audio,onActivity,onFailure:error=>{wanted=false;drawControls();status(error.type==='paused'?'已暂停。可以继续播放。':'录音暂时没有播放成功，请检查网络后重试。');onFailure(error);}});
 function persistFull(){if(mode==='full'&&fullReady&&audio.currentSrc&&Number.isFinite(audio.currentTime)){fullPosition=Math.min(duration(),audio.currentTime);report({position:fullPosition});}}
 function clearSeek(){if(seekListener){audio.removeEventListener('loadedmetadata',seekListener);seekListener=null;}}
 function stop(){persistFull();wanted=false;player.stop();clearSeek();mode=null;drawControls();}
 function drawPage(){
  const content=story.pages[page];
  $('[data-story-image]').src=content.image;$('[data-story-image]').alt=`第 ${page+1} 页插图`;
  $('[data-story-english]').textContent=content.text;$('[data-story-chinese]').textContent=content.textZh;
  $('[data-story-page-label]').textContent=`第 ${page+1} / ${story.pages.length} 页`;
  $('[data-page-select]').value=String(page);
  $('[data-reader="prev"]').disabled=page===0;$('[data-reader="next"]').disabled=page===story.pages.length-1;
  report({page});
 }
 function playPage(){
  stop();if(disposed||!canPlay())return;mode='page';wanted=true;drawControls();status('正在加载这一页的真人录音…');
  player.play(language==='zh'?story.pages[page].audioZh:story.pages[page].audio,{onEnded:()=>{
   if(disposed||mode!=='page')return;
   report({heardPage:page});wanted=false;
   if($('[data-auto-page]').checked&&page<story.pages.length-1){page++;drawPage();playPage();}
   else{drawControls();status(page===story.pages.length-1?'最后一页读完啦。':'这一页读完啦。');}
  }});
 }
 function playFull(){
  stop();if(disposed||!canPlay())return;mode='full';wanted=true;fullReady=false;
  if(fullPosition>=duration()-1)fullPosition=0;
  const startAt=fullPosition;
  seekListener=()=>{if(!disposed&&mode==='full'&&Number.isFinite(audio.duration)&&startAt<audio.duration){audio.currentTime=startAt;fullReady=true;}clearSeek();};
  audio.addEventListener('loadedmetadata',seekListener);
  drawControls();status('正在加载完整故事的真人录音…');
  player.play(language==='zh'?story.srcZh:story.src,{onEnded:()=>{if(disposed||mode!=='full')return;fullPosition=duration();wanted=false;report({position:duration(),fullEnded:true});drawControls();status('整本故事听完啦。');}});
 }
 function handleClick(event){
  const button=event.target.closest('[data-reader]');if(!button)return;
  event.stopPropagation();
  switch(button.dataset.reader){
   case'page-play':if(wanted&&mode==='page'){stop();status('已暂停。再点一次，从这一页开始。');}else playPage();break;
   case'full-play':if(wanted&&mode==='full'){stop();status('已暂停。');}else playFull();break;
   case'prev':case'next':{
    const resume=wanted&&mode==='page';if(mode==='page')stop();
    page=Math.max(0,Math.min(story.pages.length-1,page+(button.dataset.reader==='next'?1:-1)));drawPage();if(resume)playPage();break;
   }
  }
 }
 function handleChange(event){
  if(event.target.matches('[data-audio-language]')){stop();positions[language]=fullPosition;language=event.target.value==='zh'?'zh':'en';fullPosition=positions[language];report({});drawLanguage();drawControls();updateTime();status(language==='zh'?'已选择中文真人朗读。':'已选择英文真人朗读。');}

  if(event.target.matches('[data-show-chinese]'))$('[data-story-chinese]').hidden=!event.target.checked;
  if(event.target.matches('[data-page-select]')){const resume=wanted&&mode==='page';if(mode==='page')stop();page=Math.max(0,Math.min(story.pages.length-1,Number(event.target.value)));drawPage();if(resume)playPage();}
  if(event.target.matches('[data-full-seek]')){const resume=wanted&&mode==='full';if(mode==='full')stop();fullPosition=Math.max(0,Math.min(duration(),Number(event.target.value)));report({position:fullPosition});if(resume)playFull();else{updateTime();drawControls();}}
 }
 function updateTime(){if(disposed)return;const position=mode==='full'&&wanted&&fullReady?audio.currentTime:fullPosition;$('[data-full-seek]').value=String(position);$('[data-full-time]').textContent=`${formatTime(position)} / ${formatTime(duration())}`;}
 function playing(){status(mode==='full'?'正在听完整故事。可以边听边翻页。':'正在听这一页。');}
 root.addEventListener('click',handleClick);root.addEventListener('change',handleChange);
 audio.addEventListener('timeupdate',updateTime);audio.addEventListener('playing',playing);
 const timer=setInterval(()=>{if(mode==='full'&&wanted)persistFull();},5000);
 drawPage();drawLanguage();drawControls();updateTime();
 return {playFull,dispose(){if(disposed)return;stop();disposed=true;clearInterval(timer);root.removeEventListener('click',handleClick);root.removeEventListener('change',handleChange);audio.removeEventListener('timeupdate',updateTime);audio.removeEventListener('playing',playing);}};
}
