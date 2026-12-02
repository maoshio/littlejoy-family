// The public website's exploration artwork supplies the section and card layouts.
// Only installed movies and locally available word lessons are rendered here.
const views = [
  ['animation', '动画', 'video', '#ff620e'],
  ['movies', '电影', 'play', '#8b8586'],
  ['listen', '熏听', 'headphones', '#60d4ef'],
  ['playlists', '播单', 'book', '#f7c933'],
  ['plan', '成长计划', 'star', '#8bd839'],
  ['games', '互动', 'game', '#bc87ed'],
];

export function renderExplore({state,movies,lessons,esc,icon,formatTime,view='animation',navigationOnly=false}) {
  const active = views.some(([id]) => id === view) ? view : 'animation';
  const learned = new Set(state.learnedWords || []);
  const lessonDone = new Set(state.completedLessons || []);
  const quizDone = new Set(state.completedQuizzes || []);
  const completed = lessons.filter(l => lessonDone.has(l.id) && quizDone.has(l.id)).length;
  const jump = (id, label) => `<button class="xp-more" data-explore-view="${id}">${label}${icon('chevron')}</button>`;
  const heading = (title, action = '') => `<div class="xp-section-heading"><h2>${title}</h2>${action}</div>`;

  const seriesCard = l => `<button class="xp-series-card" data-open="${esc(l.id)}"><span class="xp-series-face" style="background:${esc(l.color)}" aria-hidden="true">${l.emoji}</span><h3>${esc(l.title)}</h3><span class="xp-series-details"><span>${l.words.length} 个词</span><span>英语点读</span></span><p>${l.words.slice(0, 3).map(w => esc(w.en)).join(' · ')}</p></button>`;
  const movieCard = m => `<button class="xp-film-card" data-open="${esc(m.id)}"><span class="xp-film-picture"><img src="${esc(m.poster)}" alt="" loading="lazy"><span class="xp-film-time">${formatTime(m.duration)}</span><span class="xp-film-play">${icon('play')}</span></span><span class="xp-film-description"><strong>${esc(m.title)}</strong><small>${esc(m.subtitle)}</small><span>无对白动画</span></span></button>`;
  const playlistCard = l => `<button class="xp-playlist-card" data-listen="${esc(l.id)}"><span class="xp-playlist-picture" style="background:${esc(l.color)}"><span aria-hidden="true">${l.words[0]?.picture || l.emoji}</span><span aria-hidden="true">${l.words[1]?.picture || ''}</span><span class="xp-playlist-sound">${icon('headphones')}</span></span><span class="xp-playlist-description"><strong>${esc(l.title)}</strong><small>主题词汇：${l.words.length} 个</small></span></button>`;
  const movieSection = (all = false) => `<section class="xp-section">${heading(all ? '亲子动画' : '亲子动画', all ? `<span class="xp-section-count">共 ${movies.length} 部</span>` : jump('movies','全部'))}${movies.length ? `<div class="xp-film-row${all ? ' xp-film-collection' : ''}">${movies.map(movieCard).join('')}</div>` : '<p class="xp-empty">还没有装入动画。</p>'}</section>`;
  const playlistSection = (all = false) => `<section class="xp-section">${heading(all ? '主题播单' : '推荐播单', all ? `<span class="xp-section-count">${lessons.length} 组英文词语</span>` : jump('playlists','全部'))}<div class="xp-playlist-row${all ? ' xp-playlist-collection' : ''}">${lessons.map(playlistCard).join('')}</div></section>`;

  function recommendation() {
    const resume = movies.filter(m => {
      const p = state.progress?.[m.id];
      return p && p.position > 0 && p.position < m.duration - 3;
    }).sort((a,b) => (state.progress[b.id].updatedAt || 0) - (state.progress[a.id].updatedAt || 0))[0];
    const m = resume || movies[0];
    if (!m) return '';
    return `<section class="xp-recommendation">${heading('为你推荐')}<button class="xp-feature-card" data-open="${esc(m.id)}"><span class="xp-feature-type">${resume ? '接着看' : '动画短片'}</span><span class="xp-feature-body"><strong>${esc(m.title)}</strong><img src="${esc(m.poster)}" alt=""></span><span class="xp-feature-bottom"><span>${esc(m.description)}</span><span class="xp-feature-play">${icon('play')}</span></span></button></section>`;
  }

  function planSection() {
    return `<section class="xp-section xp-plan-section">${heading('成长计划', `<span class="xp-section-count">完成 ${completed} / ${lessons.length} 组</span>`)}<p class="xp-intro">听词语，再做一次听音选图。每一组都记着你的进步。</p><div class="xp-plan-grid">${lessons.map((l,i) => {
      const heard = l.words.filter(w => learned.has(w.id)).length;
      const done = lessonDone.has(l.id), practiced = quizDone.has(l.id);
      return `<article class="xp-plan-card"><div class="xp-plan-top"><span class="xp-plan-avatar" style="background:${esc(l.color)}" aria-hidden="true">${l.emoji}</span><div><span class="xp-plan-step">第 ${i+1} 组</span><h3>${esc(l.title)}</h3></div>${done && practiced ? `<span class="xp-complete">${icon('check')}已完成</span>` : ''}</div><div class="xp-plan-meter" role="progressbar" aria-label="${esc(l.title)}词语收听进度" aria-valuemin="0" aria-valuemax="${l.words.length}" aria-valuenow="${heard}"><span style="width:${l.words.length ? heard/l.words.length*100 : 0}%"></span></div><div class="xp-plan-status"><span>听过 ${heard} / ${l.words.length} 个词</span><span>${practiced ? '选图已完成' : '选图未完成'}</span></div><div class="xp-plan-actions"><button data-open="${esc(l.id)}">${icon('volume')}${done ? '再听一遍' : '听词语'}</button><button data-quiz="${esc(l.id)}">${icon('game')}${practiced ? '再练一次' : '开始练习'}</button></div></article>`;
    }).join('')}</div></section>`;
  }

  function gameSection() {
    return `<section class="xp-section">${heading('互动练习')}<div class="xp-playlist-row xp-playlist-collection">${lessons.map(l => `<button class="xp-playlist-card" data-quiz="${esc(l.id)}"><span class="xp-playlist-picture" style="background:${esc(l.color)}"><span aria-hidden="true">${l.words[0]?.picture || l.emoji}</span><span aria-hidden="true">${l.words[1]?.picture || ''}</span><span class="xp-playlist-sound">${icon('game')}</span></span><span class="xp-playlist-description"><strong>${esc(l.title)}</strong><small>听音选图 · ${l.words.length} 个词${quizDone.has(l.id) ? ' · 已完成' : ''}</small></span></button>`).join('')}</div></section>`;
  }

  let content;
  if (active === 'movies') content = movieSection(true);
  else if (active === 'playlists' || active === 'listen') content = playlistSection(true);
  else if (active === 'plan') content = planSection();
  else if (active === 'games') content = gameSection();
  else content = `<div class="xp-opening">${recommendation()}<section class="xp-word-series">${heading('英文词汇')}<div class="xp-series-row">${lessons.map(seriesCard).join('')}</div></section></div>${movieSection()}${playlistSection()}`;

  const nav = `<nav class="xp-navigation" aria-label="探索分类">${views.map(([id,label,shape,color]) => `<button data-explore-view="${id}" class="${active === id ? 'active' : ''}" ${active === id ? 'aria-current="page"' : ''} style="--xp-nav-color:${color}"><span class="xp-nav-symbol">${icon(shape)}</span><span>${label}</span></button>`).join('')}</nav>`;
  return `<div class="explore-reference" data-explore-section="${active}">${navigationOnly?'':content}${nav}</div>`;
}
