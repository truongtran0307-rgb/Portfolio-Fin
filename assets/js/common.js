/* ============================================================
   COMMON.JS — Tiện ích dùng chung cho cả index.html & project.html
   Nạp file này TRƯỚC home.js / project.js (khai báo const ở scope
   ngoài cùng của <script> cổ điển vẫn nhìn thấy được ở các
   <script> phía sau trong cùng trang).
   ============================================================ */

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const fineCursor   = window.matchMedia('(hover:hover) and (pointer:fine)').matches;

/* ============ CÔNG TẮC SÁNG/TỐI + NGÔN NGỮ ============
   Cả hai lựa chọn được nhớ trong localStorage nên lần sau vào lại vẫn đúng ý
   người xem. Mặc định là NỀN TỐI + TIẾNG ANH — đó là diện mạo gốc của trang,
   cố ý không dò theo cài đặt máy để mọi khách lạ đều thấy đúng bản thiết kế.

   Chủ đề được đặt sớm ngay trong <head> (xem thẻ script nội tuyến ở đó) để
   trang không loé lên nền tối một nhịp rồi mới chuyển sang sáng. */

function currentTheme(){
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

function setTheme(theme){
  const t = theme === 'light' ? 'light' : 'dark';
  if(t === 'light') document.documentElement.dataset.theme = 'light';
  else delete document.documentElement.dataset.theme;
  try{ localStorage.setItem('theme', t); }catch(e){}
  syncThemeLabel();
  // Cho canvas theo dõi (và bất cứ thứ gì vẽ bằng JS) biết mà đọc lại màu
  document.dispatchEvent(new CustomEvent('themechange', { detail:{ theme:t } }));
}

/** Nút ghi chế độ mà bấm vào SẼ chuyển sang, không phải chế độ đang dùng —
 *  đang tối thì nút ghi "SÁNG". Phải chạy lại sau mỗi lần đổi ngôn ngữ, vì
 *  applyLang() vẽ lại chữ trong nút theo khoá cũ. */
function syncThemeLabel(){
  const lbl = document.querySelector('#swTheme .sw-txt');
  if(!lbl) return;
  lbl.dataset.i18n = currentTheme() === 'light' ? 'ui.theme.toDark' : 'ui.theme.toLight';
  if(typeof t === 'function') lbl.innerHTML = t(lbl.dataset.i18n);
}

/** Gắn sự kiện cho hai nút. Gọi SAU khi i18n.js đã nạp. */
function initSwitches(){
  if(typeof applyLang === 'function') applyLang();   // áp ngôn ngữ đã lưu
  setTheme(currentTheme());                          // đồng bộ nhãn + phát sự kiện

  const themeBtn = document.getElementById('swTheme');
  if(themeBtn) themeBtn.addEventListener('click', () => {
    setTheme(currentTheme() === 'light' ? 'dark' : 'light');
  });

  const langBtn = document.getElementById('swLang');
  if(langBtn && typeof applyLang === 'function') langBtn.addEventListener('click', () => {
    applyLang(LANG === 'en' ? 'vi' : 'en');
    syncThemeLabel();   // applyLang vừa ghi đè nhãn nút, đặt lại cho đúng
  });
}

/** Điều hướng có hiệu ứng crossfade (View Transitions API) nếu trình duyệt hỗ trợ.
 *  Dùng cho thay đổi NỘI DUNG TRONG CÙNG MỘT TRANG (vd: đổi dự án ở project.html).
 *  Việc chuyển sang trang html khác do @view-transition trong base.css lo,
 *  KHÔNG bọc bằng hàm này — trang cũ sẽ bị huỷ trước khi hiệu ứng kịp chạy. */
function withViewTransition(fn){
  if(!reduceMotion && document.startViewTransition){
    document.startViewTransition(fn);
  } else {
    fn();
  }
}

/**
 * Cuộn trang có quán tính (Lenis). Nạp từ CDN, KHÔNG chặn hiển thị:
 * mạng chặn hay CDN hỏng thì trang vẫn cuộn kiểu mặc định, không vỡ gì.
 * Bỏ qua trên điện thoại (cuộn cảm ứng gốc đã mượt và chính xác hơn)
 * và khi máy bật giảm chuyển động.
 * @param {Function} onFrame - gọi lại mỗi lần cuộn, để cập nhật hiệu ứng.
 */
function initSmoothScroll(onFrame){
  /* TẮT (12/2026): Lenis giữ một vòng requestAnimationFrame chạy suốt và
     bắt mọi hiệu ứng theo cuộn phải tính lại trên từng khung "cuộn giả".
     Cuộn gốc của trình duyệt chạy trên luồng riêng nên mượt hơn hẳn trên máy
     yếu, lại khỏi nạp thêm một file từ CDN. Muốn bật lại thì xoá dòng return. */
  return;
  if(reduceMotion) return;
  if(window.matchMedia('(hover:none), (pointer:coarse)').matches) return;

  const s = document.createElement('script');
  s.src = 'https://cdn.jsdelivr.net/npm/lenis@1.1.13/dist/lenis.min.js';
  s.async = true;
  s.onload = function(){
    const L = window.Lenis;
    if(typeof L !== 'function') return;
    const lenis = new L({ duration: 1.05, smoothWheel: true, touchMultiplier: 1.6 });
    (function raf(t){ lenis.raf(t); requestAnimationFrame(raf); })();
    if(onFrame) lenis.on('scroll', onFrame);

    // Link neo trong trang (#work, #about…) cuộn mượt theo cùng nhịp
    document.querySelectorAll('a[href^="#"]').forEach(a=>{
      a.addEventListener('click', e=>{
        const t = document.querySelector(a.getAttribute('href'));
        if(t){ e.preventDefault(); lenis.scrollTo(t, { offset:-20 }); }
      });
    });
  };
  s.onerror = function(){ /* im lặng: giữ nguyên cuộn mặc định */ };
  document.head.appendChild(s);
}

/**
 * Màn chờ đầu trang. Đếm theo SỐ ẢNH ĐÃ TẢI XONG THẬT, không phải đồng hồ giả —
 * mạng nhanh thì qua nhanh, không bắt người xem ngồi đợi vô cớ.
 * Luôn có chốt chặn thời gian để không bao giờ giữ người xem lại quá lâu.
 */
function initPreloader(maxWaitMs = 1500){
  const root = document.documentElement;
  const box  = document.getElementById('preloader');
  if(!box || !root.classList.contains('preloading')) return;

  const numEl = document.getElementById('preNum');
  const barEl = document.getElementById('preBar');
  /* Chỉ đếm ảnh tải ngay. Ảnh loading="lazy" (gallery Promoter nằm trong tab
     đang ẩn) sẽ KHÔNG BAO GIỜ tải cho tới khi mở tab — đếm cả chúng là màn
     chờ luôn kẹt tới hết chốt chặn thời gian, lần nào vào trang cũng vậy. */
  const imgs  = Array.from(document.images).filter(img => img.loading !== 'lazy');
  const total = imgs.length + 1;          // +1 cho sự kiện load của cả trang
  let done = 0, shown = 0, finished = false;

  const bump = () => { done++; };
  imgs.forEach(img => {
    if(img.complete) bump();
    else {
      img.addEventListener('load',  bump, { once:true });
      img.addEventListener('error', bump, { once:true });   // ảnh lỗi vẫn tính, tránh kẹt
    }
  });
  window.addEventListener('load', bump, { once:true });

  function finish(){
    if(finished) return;
    finished = true;
    if(numEl) numEl.textContent = '100';
    if(barEl) barEl.style.width = '100%';
    setTimeout(() => {
      root.classList.remove('preloading');
      root.classList.add('preloaded');
    }, reduceMotion ? 0 : 380);
  }

  (function tick(){
    if(finished) return;
    const target = done / total * 100;
    shown += (target - shown) * 0.12;      // số nhích dần cho mượt, không nhảy cóc
    const v = Math.min(Math.floor(shown), 99);
    if(numEl) numEl.textContent = String(v).padStart(3, '0');
    if(barEl) barEl.style.width = v + '%';
    if(done >= total && v >= 95) finish();
    else requestAnimationFrame(tick);
  })();

  setTimeout(finish, maxWaitMs);
}

/** Thanh tiến trình cuộn trang, gắn vào phần tử #progress. */
function initProgressBar(){
  const el = document.getElementById('progress');
  if(!el) return;
  function update(){
    const h = document.documentElement;
    const max = h.scrollHeight - h.clientHeight;
    el.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + '%';
  }
  window.addEventListener('scroll', ()=> requestAnimationFrame(update), { passive:true });
  update();
  return update;
}

/**
 * Cursor tuỳ chỉnh (ring + dot theo chuột, phồng to khi hover phần tử tương tác).
 * @param {string} hoverSelector - CSS selector các phần tử cần cursor "phồng to" khi hover.
 */
function initCustomCursor(hoverSelector){
  if(!fineCursor) return;
  const ring = document.getElementById('cursorRing');
  const dot = document.getElementById('cursorDot');
  // Thiếu 1 trong 2 phần tử -> thoát TRƯỚC khi gắn .cc, để con trỏ hệ thống
  // không bị ẩn. Gắn .cc sớm như bản cũ sẽ làm mất hẳn con trỏ trên máy
  // không dựng được con trỏ thay thế.
  if(!ring || !dot) return;
  document.documentElement.classList.add('cc');

  // Máy bật "giảm chuyển động": vòng tròn bám tức thì, bỏ độ trễ đuổi theo.
  const ease = reduceMotion ? 1 : 0.18;
  let rx=0, ry=0, mx=0, my=0, looping=false;
  // Vòng đuổi theo chỉ chạy khi vòng tròn còn cách chấm; bắt kịp rồi thì
  // nghỉ hẳn — bản cũ chạy 60 lần/giây suốt thời gian trang mở dù chuột đứng yên.
  function loop(){
    rx += (mx - rx) * ease; ry += (my - ry) * ease;
    ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%,-50%)`;
    if(Math.abs(mx - rx) + Math.abs(my - ry) > 0.3) requestAnimationFrame(loop);
    else looping = false;
  }
  window.addEventListener('mousemove', (e)=>{
    mx = e.clientX; my = e.clientY;
    dot.style.transform = `translate(${mx}px, ${my}px) translate(-50%,-50%)`;
    if(!looping){ looping = true; requestAnimationFrame(loop); }
  }, { passive:true });
  document.addEventListener('mouseover', (e)=>{
    if(e.target.closest(hoverSelector)) ring.classList.add('hover');
  });
  document.addEventListener('mouseout', (e)=>{
    if(e.target.closest(hoverSelector)) ring.classList.remove('hover');
  });
}

/**
 * Kinetic typography: tách nội dung text của phần tử thành từng ký tự
 * (<span class="ch">) để CSS chạy animation blur-in so le.
 * Giữ nguyên thẻ <br> nếu có. Gọi lại được nhiều lần (idempotent).
 * @param {Element} el       phần tử chứa text cần tách
 * @param {number}  baseMs   độ trễ khởi điểm (ms) trước khi ký tự đầu chạy
 */
function splitChars(el, baseMs = 0){
  if(!el || el.dataset.split === '1') return;
  el.dataset.split = '1';
  const lines = el.innerHTML.split(/<br\s*\/?>/i);
  let n = 0;
  el.innerHTML = lines.map(line => {
    // normalize('NFC') gộp dấu tiếng Việt vào 1 ký tự — tránh vỡ dấu khi
    // nội dung được dán từ Word/Google Docs (dạng tách dấu NFD).
    const plain = line.replace(/<[^>]*>/g, '').normalize('NFC');
    return '<span class="kin">' + Array.from(plain).map(c =>
      `<span class="ch" style="--i:${n++}">${c === ' ' ? '&nbsp;' : c}</span>`
    ).join('') + '</span>';
  }).join('<br>');
  el.style.setProperty('--base', baseMs + 'ms');
}

/**
 * Hiệu ứng GIẢI MÃ (decode / scramble): chữ chạy loạn ký tự rồi hiện dần
 * từ trái sang phải. Giữ nguyên xuống dòng <br> và khoảng trắng.
 *
 * @param {Element} el        phần tử chứa text
 * @param {number}  duration  thời lượng 1 lần giải mã (ms)
 * @param {number}  loopMs    nếu > 0 thì lặp lại sau mỗi khoảng này (ms)
 */
function decodeText(el, duration = 900, loopMs = 0){
  if(!el) return;
  const GLYPHS = "!<>-_\\/[]{}—=+*^?#§±×÷≠∆01";
  // Lưu nội dung gốc 1 lần duy nhất để mỗi vòng lặp đều giải mã đúng chữ đó
  if(!el.dataset.decodeSrc){
    el.dataset.decodeSrc = el.innerHTML;
  }
  const lines = el.dataset.decodeSrc
    .split(/<br\s*\/?>/i)
    .map(l => l.replace(/<[^>]*>/g, '').normalize('NFC'));

  if(reduceMotion){
    el.innerHTML = lines.join('<br>');
    return;
  }

  const total = lines.reduce((n, l) => n + l.length, 0);
  const frames = Math.max(1, Math.round(duration / 40));
  let frame = 0;

  clearInterval(el._decodeTimer);
  el._decodeTimer = setInterval(() => {
    frame++;
    const revealCount = Math.floor((frame / frames) * total);
    let seen = 0;
    el.innerHTML = lines.map(line =>
      Array.from(line).map(ch => {
        const i = seen++;
        if(ch === ' ') return ' ';
        if(i < revealCount) return ch;
        return `<span style="opacity:.55">${GLYPHS[Math.floor(Math.random()*GLYPHS.length)]}</span>`;
      }).join('')
    ).join('<br>');

    if(frame >= frames){
      clearInterval(el._decodeTimer);
      el.innerHTML = lines.join('<br>');
    }
  }, 40);

  /* Lặp lại theo chu kỳ.
     Mỗi vòng giải mã ghi lại innerHTML 20-25 lần liên tiếp — khá tốn. Trước
     đây nó chạy mãi kể cả khi tiêu đề đã cuộn khuất hoặc người xem sang tab
     khác. Nay chỉ chạy khi tiêu đề còn trong tầm nhìn và tab đang mở. */
  if(loopMs > 0 && !el._decodeLoop){
    const tick = () => {
      if(document.hidden || el._offscreen) return;
      decodeText(el, duration, 0);
    };
    el._decodeLoop = setInterval(tick, loopMs);

    if('IntersectionObserver' in window){
      new IntersectionObserver(([e]) => { el._offscreen = !e.isIntersecting; })
        .observe(el);
    }
  }
}

/**
 * Chạy splitChars cho phần tử khi nó cuộn vào khung nhìn (chỉ 1 lần).
 */
function kineticOnView(selector, baseMs = 0){
  const els = document.querySelectorAll(selector);
  if(!els.length) return;
  if(reduceMotion){ return; }
  const io = new IntersectionObserver((entries)=>{
    entries.forEach(entry=>{
      if(entry.isIntersecting){
        splitChars(entry.target, baseMs);
        io.unobserve(entry.target);
      }
    });
  }, { threshold:.35 });
  els.forEach(el=> io.observe(el));
}
