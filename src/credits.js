const SONG = '《南国之舞》';
const media = (file) => window.__MEDIA?.[file] || `./media/${file}`;
const LENGTH = 237;         // 3 分 57 秒
const song = new Audio(media('song.m4a'));
const piano = new Audio(media('piano.m4a'));
song.preload = piano.preload = 'auto';
let primed = false;
// iPhone 要在点按时“解锁”声音，之后才能自动播放
export function primeCredits() {
  if (primed) return;
  primed = true;
  [song, piano].forEach((a) => { a.muted = true; a.play().then(() => { if (a.dataset.live) return; a.pause(); a.currentTime = 0; a.muted = false; }).catch(() => { a.muted = false; }); });
}

const t = (text) => `<p>${text}</p>`;
const role = (job, name, words) => `<section><small>${job}</small><h3>${name}</h3>${words ? `<em>${words}</em>` : ''}</section>`;
const pic = (file, side, cap = '') => `<figure class="${side}"><img src="${media(file)}" alt="${cap}" data-file="${file}"><figcaption>${cap}</figcaption></figure>`;

const body = () => `
<h2>制作人员</h2>
${role('策划 · 总导演', 'Astra')}${role('执行制作 · 创意总监', 'Astra')}${role('美术总监 · 音频总监', 'Astra')}${role('测试主管 · 钢琴演奏', 'Astra')}
${role('主程序 · 3D 场景与交互实现', 'Claude Sonnet 5.6', '代码是我写的，心意是她给的。<br>愿收到的人，每一步都走得开心。')}
${role('部署工程师 · 后勤保障与项目参谋', 'Gemini4 Helium', '理思路、兜底杂活、不抢戏，<br>只负责让这份礼物顺利亮灯。')}
${role('视觉设计协力', 'GPT')}
<h2>Powered By</h2>${role('场景与构建', 'Three.js · Vite · Web Audio')}${role('开发工具与鸣谢', 'VS Code · GitHub')}
<h2>我们的回忆</h2>
${t('地球上有八十亿人，<br>大多与我们毫无交集。')}
${t('我们本该像无数陌生人一样，<br>做两条永远不会相交的平行线。')}
${t('可在 2026 年 5 月 24 日的凌晨，<br>我们奇迹般地相会了。')}
${t('整个过程充满了随机，<br>哪一环出一点差错，就会擦肩而过。')}
${t('但我们还是在茫茫人海里，<br>找到了彼此。')}
${pic('photo-1.jpg', 'mid', '2026.05.24')}
${pic('photo-2.jpg', 'mid small')}
${t('还记得我们最初的样子吗？')}
${pic('avatar-left.jpg', 'left avatar')}${pic('avatar-right.jpg', 'right avatar')}
${t('更美好的是，<br>连性情都如此相合。')}
${t('很快，我们就成了<br>无话不谈的朋友！！')}
${t('从六月到十一月，<br>日历上几乎每一天，都亮着。')}
${pic('chat-1.jpg', 'left cal')}${pic('chat-2.jpg', 'right cal')}
${t('感谢姐姐！感谢有你！')}
${t('陪我度过了一段超级美好的时光。')}
${t('美好的事物总是很难永恒，<br>这是我所担心的。')}
${t('但我想，即便是数十年后，<br>想起年少时的这段日子，')}
${t('我仍然会会心一笑，<br>感慨万分吧。')}
${t('我抽时间完成了这个作品～<br>希望你喜欢！')}
<pre>// 同一处越咬越深，直到露出盒子
const again = addBite(local, progress);
if (again >= 3 || biteNumber >= 7) {
  revealInnerBox();
}</pre>
${t('愿你往后的冬天都暖和，<br>想做的事都有回音。')}
${t('愿你按时吃饭，好好睡觉，<br>常常开心。')}
${t('祝你一切安好。')}
${role('特别出演', '小云姐姐', '以及每一片为你落下的雪')}
${SONG ? role('片尾曲', SONG) : ''}
<p>先别走开哦～<br>等片尾曲放完，还有一点东西留给你。<br>之后，你就可以「珍藏此刻」啦。</p>
<h3>—— 完 ——</h3>`;

const CSS = `
#roll{position:fixed;inset:0;z-index:60;overflow:hidden;touch-action:none;user-select:none;background:#0b1024e6;color:#f6ecd8;text-align:center;font:21px/2 "Ma Shan Zheng","Kaiti SC",KaiTi,serif}
#roll .list{position:absolute;left:0;right:0;top:0;padding:0 22px;will-change:transform}
#roll .open{font-size:19px;position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;gap:16px;padding:24px;transition:opacity 1.5s}
#roll .open div{opacity:0;transition:opacity 1.4s}
#roll h2{margin:130px 0 50px;color:#e3c787;font-weight:400;letter-spacing:.3em}
#roll section{margin:44px 0}#roll small{color:#a9a4b8;font-size:15px}#roll h3{font-weight:400;font-size:27px;margin:4px 0}
#roll em{font-style:normal;font-size:18px;color:#e8d9bd}
#roll p{margin:80px auto}
#roll figure{margin:50px 0;width:64%;transition:opacity 1.2s}
#roll figure img,#roll .blank{width:100%;border:7px solid #f6ecd8;border-radius:4px;box-shadow:0 12px 30px #0008;box-sizing:border-box}
#roll .blank{aspect-ratio:4/3;display:grid;place-items:center;border-style:dashed;font-size:16px}
#roll .mid{margin-inline:auto;width:80%}#roll .left{transform:rotate(-4deg)}#roll .right{margin-left:auto;transform:rotate(4deg)}
#roll .avatar{width:42%}#roll .avatar .blank,#roll .avatar img{aspect-ratio:1;object-fit:cover;border-radius:50%}
#roll .right.avatar{margin-top:-30px}
#roll .small{width:52%}
#roll .cal{display:inline-block;width:47%;margin:40px 1%;vertical-align:top}
#roll figure.gone{opacity:0}
@media(min-width:900px){
#roll p,#roll section,#roll h2,#roll pre{max-width:44%;margin-left:auto;margin-right:auto}
#roll .list figure:is(.left,.right){height:0;margin-top:0;margin-bottom:0;width:22%;position:relative;z-index:1}
#roll .list .left{margin-left:2%}#roll .list .right{margin-left:auto;margin-right:2%}
#roll .list .cal{display:block}
}
#roll pre{text-align:left;font:12px/1.7 monospace;background:#171c33;border:1px solid #3b4268;border-radius:10px;padding:16px;overflow:hidden;white-space:pre-wrap}
#roll canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
#roll .end{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:24px;padding:24px;opacity:0;pointer-events:none;transition:opacity 2s}
#roll .end figure{width:min(80%,340px);margin:0}
#roll button{font:inherit;font-size:19px;padding:5px 24px;border-radius:99px;border:1px solid #d9bd7e;background:#8f2f37;color:#fff3dc}
#roll .skip{position:absolute;right:12px;bottom:max(14px,env(safe-area-inset-bottom));font-size:14px;background:#0006;opacity:.6}
`;

export function startCredits({ lines, keep, replay, muted, dev }) {
  const style = document.createElement('style');
  style.textContent = CSS;
  const el = document.createElement('div');
  el.id = 'roll';
  el.innerHTML = `<div class="list">${body()}</div><div class="open">${lines.map((l) => `<div>${l}</div>`).join('')}</div><canvas></canvas><div class="end">${pic('ending.jpg', 'mid')}<div class="buttons" style="display:none"></div></div>`;
  document.head.append(style);
  document.body.append(el);
  const $ = (q) => el.querySelector(q);
  el.querySelectorAll('img').forEach((img) => {
    img.onerror = () => { const d = document.createElement('div'); d.className = 'blank'; d.textContent = img.dataset.file; img.replaceWith(d); };
    img.src = img.getAttribute('src');
  });
  song.muted = piano.muted = muted;
  song.dataset.live = '1';   // 解锁动作不要把正在放的歌停掉
  navigator.wakeLock?.request('screen').catch(() => {});

  const list = $('.list');
  const canvas = $('canvas');
  const ctx = canvas.getContext('2d');
  const flakes = [];
  const figures = [...list.querySelectorAll('figure')];
  const openers = [...el.querySelectorAll('.open div')];
  const rollAt = 1.5 + openers.length * 1.7 + 2;
  let time = 0, last = performance.now(), held = false, ended = false, speed = 1, started = false;
  const skip = document.createElement('button');
  skip.className = 'skip'; skip.textContent = '跳过'; skip.style.display = 'none';
  el.append(skip);

  const burst = (rect) => {
    for (let i = 0; i < 110; i++) flakes.push({ x: rect.left + Math.random() * rect.width, y: rect.top + Math.random() * rect.height, vx: (Math.random() - 0.3) * 50, vy: -20 - Math.random() * 45, r: 1 + Math.random() * 3, life: 1.5 + Math.random() * 1.5 });
  };
  let shown = false, pianoOn = false;
  const wait = document.createElement('div');
  wait.textContent = '别走开，片尾曲结束后还有一点东西～';
  wait.style.cssText = 'font-size:17px;opacity:.75';
  const buttons = () => {
    if (shown) return;
    shown = true;
    wait.remove(); skip.remove();
    const row = $('.buttons');
    row.style.cssText = 'display:flex;gap:14px';
    for (const [label, fn] of [['重温这一夜', replay], ['珍藏此刻', keep]]) {
      const b = document.createElement('button');
      b.textContent = label; b.onclick = () => { piano.pause(); fn(); };
      row.append(b);
    }
  };
  // 字幕走完：最后那张图先浮现，片尾曲继续放
  const finish = () => {
    if (ended) return;
    ended = true;
    list.style.display = 'none'; $('.open').style.display = 'none';
    const end = $('.end');
    end.style.opacity = 1; end.style.pointerEvents = 'auto';
    end.append(wait);
    skip.style.display = '';
  };
  const playPiano = () => {
    if (pianoOn || shown) return;
    pianoOn = true;
    song.pause();
    wait.textContent = '♪ 这首琴声，弹给你';
    piano.currentTime = 0;
    piano.onended = buttons;
    piano.onerror = () => setTimeout(buttons, 3000);
    piano.play().catch(() => setTimeout(buttons, 3000));
    if (piano.error) setTimeout(buttons, 3000);
  };
  // 跳过：直接来到琴声放完、按钮出现的画面
  const jump = () => { finish(); pianoOn = true; song.pause(); piano.pause(); buttons(); };
  skip.onclick = jump;
  skip.onpointerdown = (e) => e.stopPropagation();
  el.onpointerdown = () => { if (!pianoOn) { held = true; song.pause(); } };
  el.onpointerup = el.onpointercancel = () => { held = false; if (!pianoOn && started && !song.ended) song.play().catch(() => {}); };
  if (dev) {
    const fast = document.createElement('button');
    fast.textContent = '快进 ×1';
    fast.style.cssText = 'position:absolute;left:12px;top:12px;z-index:2;font-size:14px';
    fast.onpointerdown = (e) => e.stopPropagation();
    fast.onclick = () => { speed = speed === 1 ? 8 : 1; song.playbackRate = speed > 1 ? 4 : 1; fast.textContent = `快进 ×${speed}`; };
    el.append(fast);
  }

  const frame = (now) => {
    if (!el.isConnected) return;
    const dt = Math.min(0.25, (now - last) / 1000);
    last = now;
    if (!held) time += dt * speed;
    openers.forEach((o, i) => { if (time > 0.4 + i * 1.7) o.style.opacity = 1; });
    // 第一句话浮现时歌就响起
    if (!started) { started = true; song.currentTime = 0; if (!held) song.play().catch(() => {}); }
    // 歌曲在放时以歌曲进度为准，保证一起收尾
    if (!pianoOn && !song.paused && speed === 1) time = song.currentTime;
    if (!ended && time >= rollAt) {
      $('.open').style.opacity = 0;
      const length = Number.isFinite(song.duration) ? song.duration : LENGTH;
      // 字幕比歌早 12 秒走完，让最后的画面提前出现
      const p = Math.min(1, (time - rollAt) / (length - 12 - rollAt));
      list.style.transform = `translateY(${el.clientHeight - p * (el.clientHeight + list.offsetHeight)}px)`;
      figures.forEach((f) => {
        const r = f.firstElementChild.getBoundingClientRect();
        if (!f.classList.contains('gone') && r.top < el.clientHeight * 0.1) { f.classList.add('gone'); burst(r); }
      });
      if (time - rollAt > 30) skip.style.display = '';
      if (p >= 1) finish();
    } else if (!ended) list.style.transform = `translateY(${el.clientHeight}px)`;
    const total = Number.isFinite(song.duration) ? song.duration : LENGTH;
    if (ended && !held && (song.ended || time >= total)) playPiano();
    if (canvas.width !== el.clientWidth || canvas.height !== el.clientHeight) { canvas.width = el.clientWidth; canvas.height = el.clientHeight; }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#fff';
    for (let i = flakes.length - 1; i >= 0; i--) {
      const f = flakes[i];
      f.life -= dt; f.x += f.vx * dt; f.y += f.vy * dt;
      if (f.life <= 0) { flakes.splice(i, 1); continue; }
      ctx.globalAlpha = Math.min(1, f.life);
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
