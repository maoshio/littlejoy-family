// Original introductory word sets. Levels here are app-local labels, not certification.
const groups = [
  ['hello','你好，小伙伴','Hello, little friends!','日常',1,'#ffead9','👋',[
    ['hello','Hello','你好','👋','Hello, my friend!'],['bye','Bye','再见','🙋','Bye! See you soon.'],['happy','Happy','开心','😊','I am happy.'],['friend','Friend','朋友','🧒','You are my friend.'],['please','Please','请','🤲','An apple, please.'],['thanks','Thank you','谢谢','💛','Thank you, my friend.']]],
  ['animals','动物好朋友','My animal friends','动物',1,'#e3f3e9','🐻',[
    ['cat','Cat','猫','🐱','The cat says meow.'],['dog','Dog','狗','🐶','The dog says woof.'],['bird','Bird','鸟','🐦','A bird can fly.'],['rabbit','Rabbit','兔子','🐰','A rabbit can hop.'],['duck','Duck','鸭子','🦆','The duck says quack.'],['bear','Bear','熊','🐻','This is a big bear.']]],
  ['colors','彩虹的颜色','A rainbow of colors','颜色',1,'#e7eafa','🌈',[
    ['red','Red','红色','🔴','The apple is red.'],['yellow','Yellow','黄色','🟡','The sun is yellow.'],['blue','Blue','蓝色','🔵','The sky is blue.'],['green','Green','绿色','🟢','The leaf is green.'],['orange','Orange','橙色','🟠','The carrot is orange.'],['purple','Purple','紫色','🟣','The flower is purple.']]],
  ['numbers','一起数一数','Let’s count together','数字',1,'#fff0cd','🔢',[
    ['one','One','一','1️⃣','One little star.'],['two','Two','二','2️⃣','Two little birds.'],['three','Three','三','3️⃣','Three little ducks.'],['four','Four','四','4️⃣','Four little flowers.'],['five','Five','五','5️⃣','Five little fingers.'],['six','Six','六','6️⃣','Six little apples.']]],
  ['food','美味小厨房','Yummy little kitchen','食物',2,'#ffe8df','🍓',[
    ['apple','Apple','苹果','🍎','I like apples.'],['banana','Banana','香蕉','🍌','This banana is yellow.'],['milk','Milk','牛奶','🥛','I drink milk.'],['bread','Bread','面包','🍞','This is my bread.'],['water','Water','水','💧','Some water, please.'],['strawberry','Strawberry','草莓','🍓','The strawberry is sweet.']]],
  ['nature','去大自然玩','Let’s go outside','自然',2,'#dff1f5','🌻',[
    ['sun','Sun','太阳','☀️','The sun is warm.'],['moon','Moon','月亮','🌙','Good night, moon.'],['star','Star','星星','⭐','I can see a star.'],['tree','Tree','树','🌳','The tree is tall.'],['flower','Flower','花','🌸','Look at the flower.'],['rain','Rain','雨','🌧️','Here comes the rain.']]],
];
export const lessons = groups.map(([id,title,subtitle,theme,level,color,emoji,words])=>({
  id,title,subtitle,theme,level,color,emoji,type:'lesson',duration:90,
  description:'6个英文词语，听发音、看图片，再用听音选图练一练。',
  words:words.map(([key,en,zh,picture,sentence])=>({id:`${id}:${key}`,en,zh,picture,sentence})),
  source:'原创词卡与例句',credit:'本应用原创练习；开放授权单词发音',
}));
export const allWords = lessons.flatMap(l=>l.words.map(w=>({...w,lessonId:l.id,color:l.color})));
export const themes = ['全部','故事','动物','颜色','数字','食物','自然','日常','冒险'];
export function searchItems(items,query='',theme='全部',level=0){
  const q=query.trim().toLocaleLowerCase();
  return items.filter(i=>(theme==='全部'||i.theme===theme)&&(!level||i.level===Number(level))&&(!q||[i.title,i.titleZh,i.subtitle,i.theme,...(i.words||[]).flatMap(w=>[w.en,w.zh])].join(' ').toLocaleLowerCase().includes(q)));
}
