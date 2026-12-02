export function renderParentHome({state,esc,icon,remainingSeconds,formatTime,movies,lessons,stories=[],pronunciations}) {
  const arrow = '<span class="parent-chevron" aria-hidden="true">›</span>';
  const row = (label, value='') => `<span>${label}</span><span class="parent-row-tail">${value ? `<span>${value}</span>` : ''}${arrow}</span>`;
  const favoriteCount = [...movies,...lessons,...stories].filter(item => state.favorites.includes(item.id)).length;
  const sources = movies.map(m => `<article><strong>${esc(m.title)} · ${esc(m.subtitle)}</strong><p>${esc(m.credit)}</p><a href="${esc(m.source)}" target="_blank" rel="noopener">官方来源</a> · <a href="${esc(m.license)}" target="_blank" rel="noopener">CC BY 4.0 许可</a><p>保留完整片尾。</p></article>`).join('');
  return `<section class="parent-home" aria-label="家长中心">
    <header class="parent-account">
      <span class="parent-avatar"><img src="./assets/ui/today.svg" alt=""></span>
      <div class="parent-account-name"><h1>宝贝家长</h1><p>家长模式</p></div>
      <button class="parent-family-link" type="button" data-action="exit-parent">启蒙家庭首页 ${arrow}</button>
    </header>
    <div class="parent-sheet">
      <div class="parent-child">
        <span class="parent-child-avatar"><img src="./assets/ui/baby.svg" alt=""></span>
        <div><strong>${esc(state.profile.name)}</strong><span class="parent-level">Level ${state.profile.level}</span></div>
        <button class="parent-space-link" type="button" data-route="mine">前往宝贝空间 ${arrow}</button>
      </div>
      <nav class="parent-group parent-library" aria-label="播单与听单">
        <button class="parent-row" type="button" data-route="mine">${row('收藏播单',`${favoriteCount} 个`)}</button>
        <button class="parent-row" type="button" data-route="listen">${row('听单',`${stories.length} 本故事`)}</button>
      </nav>
      <form id="settings-form" class="parent-settings-form">
        <h2 class="parent-group-heading"><span class="parent-heading-icon">A</span>启蒙设置</h2>
        <div class="parent-group">
          <details class="parent-setting">
            <summary class="parent-row">${row('宝贝资料',esc(state.profile.name))}</summary>
            <div class="parent-setting-body"><label class="field"><span>宝贝昵称</span><input name="name" maxlength="24" value="${esc(state.profile.name)}" required></label></div>
          </details>
          <details class="parent-setting">
            <summary class="parent-row">${row('启蒙等级',`Level ${state.profile.level}`)}</summary>
            <div class="parent-setting-body"><label class="field"><span>当前启蒙等级</span><select name="level">${[1,2,3,4,5].map(n=>`<option value="${n}" ${state.profile.level===n?'selected':''}>Level ${n} · ${['入门','提高','进阶','熟练','长故事'][n-1]}</option>`).join('')}</select></label><p>这里记录宝贝当前的启蒙等级。故事库包含 Level 1–5 全部五个阅读等级；等级表示阅读难度，不是儿童年龄。</p></div>
          </details>
        </div>
        <h2 class="parent-group-heading"><span class="parent-heading-icon">${icon('video')}</span>管控设置</h2>
        <div class="parent-group">
          <details class="parent-setting">
            <summary class="parent-row">${row('播放设置',state.settings.autoplay?'连续播放':'播完停止')}</summary>
            <div class="parent-setting-body"><label class="parent-switch-row"><span>自动播放下一部动画</span><input type="checkbox" name="autoplay" ${state.settings.autoplay?'checked':''}><span class="parent-switch" aria-hidden="true"></span></label><p>关闭后，每部动画播放完会停下。</p></div>
          </details>
          <details class="parent-setting">
            <summary class="parent-row">${row('时长管控',`每天 ${state.settings.dailyLimit} 分钟`)}</summary>
            <div class="parent-setting-body"><label class="field"><span>每日听看总时长 <b id="limit-value">${state.settings.dailyLimit}</b> 分钟</span><input name="dailyLimit" id="limit-input" type="range" min="5" max="120" step="5" value="${state.settings.dailyLimit}"></label><div class="parent-range-labels"><span>5 分钟</span><span>120 分钟</span></div><p>今日已使用 ${formatTime(state.daily.seconds)}，剩余 ${formatTime(remainingSeconds(state))}。到达上限后，动画与真人录音会停止。</p></div>
          </details>
        </div>
        <h2 class="parent-group-heading"><span class="parent-heading-icon">${icon('lock')}</span>其他设置</h2>
        <div class="parent-group">
          <details class="parent-setting">
            <summary class="parent-row">${row('家长解锁',state.settings.pinHash?'密码解锁':'算术验证')}</summary>
            <div class="parent-setting-body"><p>${state.settings.pinHash?'已设置家长密码。下方留空可保留原密码。':'当前使用算术验证，也可以设置家长密码。'}</p><label class="field"><span>${state.settings.pinHash?'更换':'设置'}家长密码</span><input name="pin" type="password" inputmode="numeric" pattern="[0-9]{4,8}" minlength="4" maxlength="8" autocomplete="new-password" placeholder="4–8位数字，选填"></label><label class="field"><span>再输入一次</span><input name="pinConfirm" type="password" inputmode="numeric" maxlength="8" autocomplete="new-password" placeholder="确认家长密码"></label></div>
          </details>
        </div>
        <div id="settings-message" class="form-message parent-form-message" aria-live="polite"></div>
        <div class="parent-save-row"><button type="submit" class="parent-save">保存设置</button></div>
      </form>
      <h2 class="parent-group-heading"><span class="parent-heading-icon">${icon('book')}</span>本设备与内容</h2>
      <div class="parent-group parent-about">
        <button class="parent-row" type="button" data-action="cache-library">${row('保存整套故事供离线使用','40 本 · 约244 MB')}</button><button class="parent-row" type="button" data-action="install">${row('添加到主屏幕')}</button>
        <details class="parent-setting"><summary class="parent-row">${row('本设备数据')}</summary><div class="parent-setting-body"><p>昵称、收藏、学习记录和家长密码摘要保存在当前浏览器，不上传服务器。清除浏览器数据会一并清除这些记录。</p><p>应用界面、词卡与英文发音录音会在首次联网加载后缓存。动画请在播放器中点“离线保存”。绘本可在阅读时保存整本，也可在这里保存全部故事。浏览器内的家长验证不能代替设备的儿童模式。</p></div></details>
        <details class="parent-setting"><summary class="parent-row">${row('内容与来源')}</summary><div class="parent-setting-body parent-source-list"><p>小小乐趣是独立的非商业家庭学习项目，与小小优趣及内容提供方无隶属或合作关系。界面图标和插图为原创，未接入原版账号或专有片库。现有 ${movies.length} 部完整动画短片、Storybooks Canada 整套 ${stories.length} 本真人朗读绘本、${lessons.length} 组真人单词点读。全部故事均含完整正文、插图及中英文整本和分页真人录音。</p>${sources}<article><strong>英语点读与小游戏</strong><p>词卡与小游戏为本应用原创；36个英文词语全部配有真人录音。无系统朗读、无合成语音回退。</p></article><details class="parent-story-credits"><summary>查看 ${stories.length} 本故事署名</summary>${stories.map(s=>`<article><strong>${esc(s.titleZh)} · ${esc(s.title)}</strong><p>${esc(s.attribution)}</p><a href="${esc(s.source)}" target="_blank" rel="noopener">原始故事</a> · <a href="${esc(s.licenseUrl)}" target="_blank" rel="noopener">${esc(s.textLicense)}</a></article>`).join('')}</details><details class="parent-audio-credits"><summary>查看英文发音录音署名</summary>${Object.values(pronunciations).map(p=>`<article><strong>${esc(p.word)}</strong><p>${esc(p.credit)}</p><a href="${esc(p.source)}" target="_blank" rel="noopener">原始录音</a> · <a href="${esc(p.license)}" target="_blank" rel="noopener">许可条款</a></article>`).join('')}</details></div></details>
      </div>
    </div>
  </section>`;
}
