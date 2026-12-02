const isObject=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const validId=id=>/^story-\d{4}$/.test(id);
const number=(value,fallback=0)=>typeof value==='number'&&Number.isFinite(value)?value:fallback;
const bound=(value,max)=>Math.max(0,Math.min(max,number(value)));
function cleanEntry(entry={}){
 const heard=value=>[...new Set((Array.isArray(value)?value:[]).filter(n=>Number.isInteger(n)&&n>=0&&n<500))].sort((a,b)=>a-b);
 return {language:entry.language==='zh'?'zh':'en',positionZh:bound(entry.positionZh,86400),heardZh:heard(entry.heardZh),fullEndedZh:entry.fullEndedZh===true,page:Math.trunc(bound(entry.page,499)),heard:[...new Set((Array.isArray(entry.heard)?entry.heard:[]).filter(n=>Number.isInteger(n)&&n>=0&&n<500))].sort((a,b)=>a-b),position:bound(entry.position,86400),fullEnded:entry.fullEnded===true,updatedAt:bound(entry.updatedAt,Number.MAX_SAFE_INTEGER)};
}
export function cleanStoryProgress(value){
 if(!isObject(value))return {};
 return Object.fromEntries(Object.entries(value).filter(([id,entry])=>validId(id)&&isObject(entry)).map(([id,entry])=>[id,cleanEntry(entry)]));
}
export function updateStoryProgress(state,id,patch,pageCount,duration,now=Date.now()){
 if(!validId(id)||!isObject(patch)||!Number.isInteger(pageCount)||pageCount<1||pageCount>500)return state;
 const before=cleanEntry(state.storyProgress?.[id]);
 const language=patch.language==='zh'?'zh':patch.language==='en'?'en':before.language;
 const heardField=language==='zh'?'heardZh':'heard',positionField=language==='zh'?'positionZh':'position',endedField=language==='zh'?'fullEndedZh':'fullEnded';
 const after={...before,language,updatedAt:bound(now,Number.MAX_SAFE_INTEGER)};
 if(Number.isInteger(patch.page))after.page=bound(patch.page,pageCount-1);
 if(Number.isInteger(patch.heardPage)&&patch.heardPage>=0&&patch.heardPage<pageCount)after[heardField]=[...new Set([...before[heardField],patch.heardPage])].sort((a,b)=>a-b);
 if(typeof patch.position==='number'&&Number.isFinite(patch.position))after[positionField]=bound(patch.position,Math.max(0,number(duration)));
 if(patch.fullEnded===true)after[endedField]=true;
 return {...state,storyProgress:{...state.storyProgress,[id]:after}};
}
export function storyFinished(progress,pageCount){const allHeard=heard=>pageCount>0&&new Set((heard||[]).filter(n=>Number.isInteger(n)&&n>=0&&n<pageCount)).size===pageCount;return !!progress&&(progress.fullEnded===true||progress.fullEndedZh===true||allHeard(progress.heard)||allHeard(progress.heardZh));}
