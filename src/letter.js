const CSS = `
#desk{position:fixed;inset:0;z-index:50;display:flex;flex-direction:column;align-items:center;justify-content:safe center;gap:14px;overflow-y:auto;padding:24px 16px;background:radial-gradient(circle at 50% 40%,#5a3d2e,#241712);color:#f6ecd8;font-family:"Ma Shan Zheng","Kaiti SC",KaiTi,serif}
#desk .tip{font-size:19px;margin:0;text-align:center}
#desk button.go{font-size:19px;font-family:inherit;padding:10px 28px;border-radius:99px;border:1px solid #d9bd7e;background:#8f2f37;color:#fff3dc}
.paper{position:relative;width:min(380px,100%);padding:30px 26px;background:#fbf4e4;color:#5b2a22;border:10px solid transparent;border-image:repeating-linear-gradient(45deg,#8f2f37 0 9px,#fbf4e4 9px 15px,#2f5a45 15px 24px,#fbf4e4 24px 30px) 10;box-shadow:0 14px 40px #0007;font-size:18px;line-height:1.7;transition:transform .9s,opacity .9s;transform-origin:center}
.paper h2{font:38px "Great Vibes",cursive;text-align:center;margin:0 0 6px}
.paper p{margin:8px 0 2px}
.paper textarea{width:100%;height:62px;border:0;resize:none;font-size:18px;line-height:31px;font-family:inherit;color:#33467a;background:repeating-linear-gradient(transparent 0 30px,#cbb58a 30px 31px)}
.paper.fold{transform:perspective(700px) rotateX(70deg) scale(.45);opacity:0}
.pin{position:absolute;right:10px;top:10px;width:54px;height:54px;border:0;padding:0;background:none}
.env{position:relative;width:min(360px,100%);aspect-ratio:3/2;flex:none}
.env>svg{width:100%;height:100%;filter:drop-shadow(0 12px 18px #0008)}
.flap{position:absolute;inset:0;transform-origin:50% 4%;transform:rotateX(180deg);transition:transform .9s;pointer-events:none}
.flap.shut{transform:none}
.wax,.mark{position:absolute;left:50%;top:58%;width:96px;height:96px;margin:-48px}
.tool{width:96px;touch-action:none;cursor:grab;position:relative;z-index:2;flex:none}
.post{position:absolute;right:5%;top:8%;width:21%}
`;
const flake = (c) => `<g stroke="${c}" stroke-width="2.4" stroke-linecap="round" fill="none">${[0, 60, 120, 180, 240, 300].map((a) => `<path transform="rotate(${a} 50 44)" d="M50 44V22M50 30l-6-6M50 30l6-6"/>`).join('')}</g>`;
const wax = (pressed) => `<svg viewBox="0 0 100 100" width="100%"><path fill="#8d1f2a" d="M50 4c14-2 20 9 30 14s18 14 15 27 2 24-10 33-19 19-35 17-27-3-33-15S1 62 5 48s3-26 17-32S38 6 50 4Z"/><circle cx="50" cy="50" r="38" fill="#a52a35" stroke="#c2545a" stroke-width="2"/>${pressed ? `${flake('#f0b9a8')}<path id="arc" d="M19 52a31 31 0 0 0 62 0" fill="none"/><text font-size="14" font-family="Georgia,serif" font-style="italic" fill="#f6cbb8"><textPath href="#arc" startOffset="50%" text-anchor="middle">Clouding</textPath></text>` : ''}</svg>`;
const stamper = `<svg viewBox="0 0 100 150" width="100%"><ellipse cx="50" cy="26" rx="24" ry="24" fill="#7c4a2c"/><path d="M40 44h20l-4 34 12 22H32l12-22Z" fill="#96603a"/><rect x="24" y="100" width="52" height="18" rx="4" fill="#d9bd7e"/><rect x="18" y="118" width="64" height="14" rx="5" fill="#b99555"/>${flake('#fff3dc').replace('stroke=', 'transform="translate(30 4) scale(.4)" stroke=')}</svg>`;
export const postage = `<svg viewBox="0 0 80 100" width="100%"><rect width="80" height="100" fill="#fbf4e4"/><path d="M0 0H80V100H0Z" fill="none" stroke="#5a3d2e" stroke-width="6" stroke-dasharray="0 9" stroke-linecap="round"/><rect x="7" y="7" width="66" height="86" fill="#27346a"/><path d="M40 22 25 48h8L20 68h40L47 48h8Z" fill="#f1e9d8"/><path d="m40 11 3 7h7l-6 4 2 7-6-4-6 4 2-7-6-4h7Z" fill="#e8c983"/><g fill="#f6ecd8" font-family="Georgia,serif" text-anchor="middle"><text x="40" y="80" font-size="8">NORTH POLE POST</text><text x="40" y="90" font-size="9">12.25</text></g></svg>`;
export const envelope = (front) => front
  ? `<svg viewBox="0 0 360 240"><rect width="360" height="240" rx="6" fill="#f3e6cb"/><rect x="8" y="8" width="344" height="224" fill="none" stroke="#8f2f37" stroke-width="5" stroke-dasharray="16 10"/><g fill="#3b2a22" font-family="Georgia,serif" font-size="14">${['Santa Claus', 'Santa Claus’ Main Post Office', 'Tähtikuja 1', '96930 Arctic Circle', 'FINLAND'].map((t, i) => `<text x="70" y="${124 + i * 20}">${t}</text>`).join('')}</g></svg>`
  : `<svg viewBox="0 0 360 240"><rect width="360" height="240" rx="6" fill="#eadbbb"/><path d="M0 240 180 110 360 240M0 0l150 135M360 0 210 135" fill="none" stroke="#b79d70" stroke-width="2"/></svg>`;
const flapSvg = `<svg viewBox="0 0 360 240" width="100%" height="100%"><path d="M0 8H360L196 144q-16 12-32 0Z" fill="#f3e6cb" stroke="#b79d70" stroke-width="2"/></svg>`;
const button = `<svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="28" fill="#2f5a45" stroke="#d9bd7e" stroke-width="3"/><circle cx="30" cy="30" r="19" fill="none" stroke="#d9bd7e" stroke-dasharray="3 4"/><path d="M23 23l14 14M37 23 23 37" stroke="#f6ecd8" stroke-width="3"/><g fill="#14281f">${[[23, 23], [37, 23], [23, 37], [37, 37]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.5"/>`).join('')}</g></svg>`;

export function startLetter({ sound, done }) {
  const style = document.createElement('style');
  style.textContent = CSS;
  const desk = document.createElement('div');
  desk.id = 'desk';
  document.head.append(style);
  document.body.append(desk);
  const show = (tip, html) => { desk.innerHTML = `<p class="tip">${tip}</p>${html}`; desk.scrollTop = 0; };
  const $ = (q) => desk.querySelector(q);
  const next = (label, fn) => {
    const b = document.createElement('button');
    b.className = 'go'; b.textContent = label;
    b.onclick = () => { b.remove(); sound('click'); fn(); };
    desk.append(b);
  };
  // 拖到目标附近松手即成功；轻点也可以
  const drag = (el, target, ok) => {
    let start = null;
    el.onpointerdown = (e) => { start = [e.clientX, e.clientY]; el.setPointerCapture(e.pointerId); };
    el.onpointermove = (e) => { if (start) el.style.transform = `translate(${e.clientX - start[0]}px,${e.clientY - start[1]}px)`; };
    el.onpointercancel = () => { start = null; el.style.transform = ''; };
    el.onpointerup = (e) => {
      if (!start) return;
      const tap = Math.hypot(e.clientX - start[0], e.clientY - start[1]) < 8;
      start = null;
      const r = target.getBoundingClientRect();
      if (tap || Math.hypot(e.clientX - r.x - r.width / 2, e.clientY - r.y - r.height / 2) < 110) { el.onpointerdown = null; el.style.visibility = 'hidden'; ok(); }
      else el.style.transform = '';
    };
  };

  function write() {
    show('盒子里还有礼物。给圣诞老人写封信吧<br><small>悄悄写吧，只有你能看到<br>不会保存，也不会发送</small>', `<div class="paper"><h2>Dear Santa,</h2><p>亲爱的圣诞老人：<br>我住得有点远，但这一年有认真生活。</p><p>这个圣诞节，我想要……</p><textarea></textarea><p>新的一年，我希望……</p><textarea></textarea><p>还有一些心里话：</p><textarea></textarea><p style="text-align:right">盼回信的人</p></div>`);
    next('写好了，折起来', () => { $('.paper').classList.add('fold'); sound('paper'); setTimeout(() => { desk.remove(); style.remove(); done(); }, 950); });
  }
  write();
}
