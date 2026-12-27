/**
 * Granny Awards 유틸리티 (GRAMMY 스타일 축음기 엠블럼, YouTube 자동 검색, 카운트다운, 컨페티)
 */
window.GrannyHelpers = (function () {
  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizeUrl(url) {
    const trimmed = (url || '').trim();
    if (!trimmed) return '';
    if (/^https?:\/\//i.test(trimmed) || /^data:image\//i.test(trimmed)) return trimmed;
    if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed)) return 'https://' + trimmed;
    return '';
  }

  function detectLinkBadge(url) {
    const safe = sanitizeUrl(url);
    if (!safe) return null;
    const lower = safe.toLowerCase();
    if (lower.includes('youtube.com') || lower.includes('youtu.be')) return { label: 'YouTube', icon: '▶' };
    if (lower.includes('netflix.com')) return { label: 'Netflix', icon: 'N' };
    if (lower.includes('spotify.com')) return { label: 'Spotify', icon: '♫' };
    if (lower.includes('watcha.com')) return { label: 'Watcha', icon: '★' };
    if (lower.includes('tving.com')) return { label: 'TVING', icon: '▶' };
    return { label: '링크 보기', icon: '↗' };
  }

  function formatRevealLabel(iso) {
    if (!iso) return '어워즈 당일';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function getCountdownParts(iso) {
    if (!iso) return null;
    const target = new Date(iso).getTime();
    if (Number.isNaN(target)) return null;
    const diff = Math.max(0, target - Date.now());
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const mins = Math.floor((diff / (1000 * 60)) % 60);
    const secs = Math.floor((diff / 1000) % 60);
    return {
      diff,
      days: String(days).padStart(2, '0'),
      hours: String(hours).padStart(2, '0'),
      mins: String(mins).padStart(2, '0'),
      secs: String(secs).padStart(2, '0'),
    };
  }

  /**
   * 다양한 YouTube URL (watch, youtu.be, shorts, live, music)에서 영상 ID 추출
   */
  function extractYouTubeId(url) {
    const raw = (url || '').trim();
    if (!raw) return '';
    const patterns = [
      /(?:youtube\.com\/watch\?(?:.*&)?v=)([a-zA-Z0-9_-]{11})/,
      /(?:youtu\.be\/)([a-zA-Z0-9_-]{11})/,
      /(?:youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
      /(?:youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
      /(?:youtube\.com\/live\/)([a-zA-Z0-9_-]{11})/,
    ];
    for (const re of patterns) {
      const m = raw.match(re);
      if (m && m[1]) return m[1];
    }
    return '';
  }

  /**
   * 제목 키워드로 관련 YouTube 영상 자동 검색
   */
  async function searchYouTube(query) {
    const q = (query || '').trim();
    if (q.length < 2) return [];
    const res = await fetch(`/api/youtube-search?q=${encodeURIComponent(q)}`);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.items) ? data.items : [];
  }

  function compressImageFile(file) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) {
        reject(new Error('이미지 파일만 첨부할 수 있습니다.'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('이미지를 읽지 못했습니다.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('이미지를 불러오지 못했습니다.'));
        img.onload = () => {
          const maxDim = 680;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          canvas.getContext('2d').drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.78));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function launchGoldConfetti() {
    const canvas = document.getElementById('confetti-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const colors = ['#F6E4AD', '#CFA849', '#FFF7DB', '#9E7820', '#861B2D'];
    const particles = Array.from({ length: 80 }, (_, i) => {
      const angle = (Math.PI * 2 * i) / 80 + (Math.random() - 0.5) * 0.45;
      const speed = 3.2 + Math.random() * 8;
      return {
        x: window.innerWidth / 2,
        y: window.innerHeight * 0.4,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 4,
        w: 5 + Math.random() * 5,
        h: 3 + Math.random() * 4,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.25,
        color: colors[i % colors.length],
        alpha: 1,
      };
    });

    let frame = 0;
    function tick() {
      frame++;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      let alive = false;
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.16;
        p.vx *= 0.99;
        p.rot += p.vRot;
        if (frame > 60) p.alpha -= 0.02;
        if (p.alpha > 0 && p.y < window.innerHeight + 25) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.alpha);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          ctx.restore();
        }
      }
      if (alive && frame < 140) requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }
    requestAnimationFrame(tick);
  }

  function showToast(message, isError = false) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = 'toast' + (isError ? ' error' : '');
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 2600);
  }

  // GRAMMY-Inspired Golden Gramophone Emblem SVG
  const GRAMOPHONE_SVG = `
    <svg width="54" height="54" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="grammyGold" x1="12" y1="6" x2="52" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FFF7D9"/>
          <stop offset="45%" stop-color="#E1BF63"/>
          <stop offset="100%" stop-color="#8C6A1D"/>
        </linearGradient>
      </defs>
      <!-- Horn bell -->
      <path d="M21 11C28 6 40 7 47 16C40 24 31 28 24 30C21 25 19 17 21 11Z" fill="url(#grammyGold)"/>
      <ellipse cx="34.5" cy="13.5" rx="5.5" ry="9.5" transform="rotate(36 34.5 13.5)" fill="#1A140B" opacity="0.55"/>
      <!-- Tone arm -->
      <path d="M25 29C22 33 21 37 22 41H37" stroke="url(#grammyGold)" stroke-width="2.6" stroke-linecap="round"/>
      <!-- Platter -->
      <rect x="20" y="42" width="24" height="3.2" rx="1.6" fill="url(#grammyGold)"/>
      <!-- Base -->
      <path d="M16 48C16 46.3 17.3 45 19 45H45C46.7 45 48 46.3 48 48V53H16V48Z" fill="url(#grammyGold)"/>
      <rect x="13" y="53" width="38" height="3.5" rx="1.2" fill="url(#grammyGold)"/>
    </svg>
  `;

  const MINI_CREST_SVG = `
    <svg width="18" height="18" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M21 11C28 6 40 7 47 16C40 24 31 28 24 30C21 25 19 17 21 11Z" fill="#E8CA72"/>
      <path d="M25 29C22 33 21 37 22 41H37" stroke="#CFA849" stroke-width="4" stroke-linecap="round"/>
      <rect x="16" y="44" width="32" height="9" rx="2" fill="#E8CA72"/>
    </svg>
  `;

  return {
    escapeHtml,
    sanitizeUrl,
    detectLinkBadge,
    formatRevealLabel,
    getCountdownParts,
    extractYouTubeId,
    searchYouTube,
    compressImageFile,
    launchGoldConfetti,
    showToast,
    GRAMOPHONE_SVG,
    MINI_CREST_SVG,
  };
})();
