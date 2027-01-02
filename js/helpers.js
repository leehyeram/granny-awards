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

  /**
   * 최종 선정 축하 다중 폭죽 이펙트 (방사형 불꽃 + 잔상 + 반짝임)
   */
  function launchFireworks(mode = 'best') {
    const canvas = document.getElementById('confetti-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const W = window.innerWidth;
    const H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const palettes =
      mode === 'worst'
        ? [
            ['#FF5C77', '#FF99AA', '#F6E4AD', '#D43F5C'],
            ['#C77DFF', '#F6E4AD', '#FF6B8B', '#FFF0F3'],
            ['#F6E4AD', '#CFA849', '#FF4D6D', '#FFFFFF'],
          ]
        : [
            ['#FFF8DC', '#F6E4AD', '#E1BF63', '#CFA849'],
            ['#FFE57F', '#FFD54F', '#FFFFFF', '#F6E4AD'],
            ['#F6E4AD', '#FFB703', '#FF8FA3', '#FFF8DC'],
            ['#80ED99', '#F6E4AD', '#FFFFFF', '#CFA849'],
          ];

    const sparks = [];
    const rings = [];

    function spawnBurst(cx, cy, palette, count = 58, power = 1) {
      rings.push({ x: cx, y: cy, r: 4, maxR: 68 * power, alpha: 0.7, color: palette[0] });
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
        const speed = (2.2 + Math.random() * 6.5) * power;
        sparks.push({
          x: cx,
          y: cy,
          px: cx,
          py: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.8,
          size: 1.8 + Math.random() * 2.6,
          color: palette[i % palette.length],
          alpha: 1,
          decay: 0.012 + Math.random() * 0.012,
          twinkle: Math.random() * Math.PI * 2,
        });
      }
    }

    // 4연속 시차 폭죽 폭발
    const bursts = [
      { delay: 0, x: W * 0.5, y: H * 0.34, power: 1.15 },
      { delay: 220, x: W * 0.26, y: H * 0.26, power: 0.92 },
      { delay: 420, x: W * 0.74, y: H * 0.28, power: 0.95 },
      { delay: 680, x: W * 0.5, y: H * 0.22, power: 1.05 },
    ];

    bursts.forEach((b, idx) => {
      setTimeout(() => {
        spawnBurst(b.x, b.y, palettes[idx % palettes.length], 60, b.power);
      }, b.delay);
    });

    let frame = 0;
    function tick() {
      frame++;
      ctx.clearRect(0, 0, W, H);

      // 충격파 링
      for (let i = rings.length - 1; i >= 0; i--) {
        const rg = rings[i];
        rg.r += (rg.maxR - rg.r) * 0.16;
        rg.alpha -= 0.04;
        if (rg.alpha <= 0) {
          rings.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = rg.alpha;
        ctx.strokeStyle = rg.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 불꽃 입자 + 꼬리 잔상
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i];
        p.px = p.x;
        p.py = p.y;
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.968;
        p.vy = p.vy * 0.968 + 0.085;
        p.alpha -= p.decay;
        p.twinkle += 0.35;
        if (p.alpha <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        const flicker = 0.72 + 0.28 * Math.sin(p.twinkle);
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha * flicker);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.px, p.py);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (frame < 190 || sparks.length > 0 || rings.length > 0) {
        requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, W, H);
      }
    }
    requestAnimationFrame(tick);
  }

  /**
   * 인스타그램 4:5 피드 요약 이미지 생성 (1080 x 1350 PNG, 1장 요약 or 2장 분할)
   */
  function drawWrappedLines(ctx, text, maxWidth, maxLines) {
    const str = String(text || '').trim();
    if (!str) return [];
    const lines = [];
    let current = '';
    for (const ch of str) {
      const test = current + ch;
      if (ctx.measureText(test).width > maxWidth && current.length > 0) {
        lines.push(current);
        current = ch;
        if (lines.length >= maxLines) break;
      } else {
        current = test;
      }
    }
    if (lines.length < maxLines && current) {
      lines.push(current);
    } else if (lines.length === maxLines && current) {
      let last = lines[maxLines - 1];
      while (ctx.measureText(last + '…').width > maxWidth && last.length > 1) {
        last = last.slice(0, -1);
      }
      lines[maxLines - 1] = last + '…';
    }
    return lines;
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function loadCanvasImage(url) {
    const safe = sanitizeUrl(url);
    if (!safe) return Promise.resolve(null);
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      const timer = setTimeout(() => resolve(null), 5000);
      img.onload = () => {
        clearTimeout(timer);
        resolve(img.naturalWidth > 0 ? img : null);
      };
      img.onerror = () => {
        clearTimeout(timer);
        resolve(null);
      };
      img.src = safe.startsWith('data:image/')
        ? safe
        : `/api/image-proxy?url=${encodeURIComponent(safe)}`;
    });
  }

  function drawCoverImage(ctx, img, x, y, w, h, radius, borderColor) {
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    if (!iw || !ih) return;
    const scale = Math.max(w / iw, h / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = x + (w - dw) / 2;
    const dy = y + (h - dh) / 2;

    ctx.save();
    drawRoundedRect(ctx, x, y, w, h, radius);
    ctx.clip();
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.restore();

    if (borderColor) {
      ctx.save();
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 1.6;
      drawRoundedRect(ctx, x, y, w, h, radius);
      ctx.stroke();
      ctx.restore();
    }
  }

  async function generateInstagramCards({ edition, categories, entries, pageCount = 2, theme = 'dark' }) {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch (_) {}
    }

    const W = 1080;
    const H = 1350;
    const edEntries = entries.filter((e) => e.editionId === edition.id);
    const hasExplicitWinners = edEntries.some((e) => e.isWinner);
    const isArchived = edition.status === 'archived';

    // 부문별 BEST / WORST / PICK 요약 데이터 + BEST 기준 대표 썸네일 수집
    const rawRows = categories.map((cat, idx) => {
      const catAll = edEntries.filter((e) => e.categoryId === cat.id);
      const selected = isArchived
        ? catAll
        : hasExplicitWinners
        ? catAll.filter((e) => e.isWinner)
        : catAll;

      const bestList = selected.filter((e) => e.awardType !== 'worst');
      const worstList = selected.filter((e) => e.awardType === 'worst');
      const bestThumbUrl = bestList.find((e) => sanitizeUrl(e.imageUrl))?.imageUrl || '';

      return {
        num: idx + 1,
        cat,
        bestText: bestList.map((e) => e.title).join(' · '),
        worstText: worstList.map((e) => e.title).join(' · '),
        bestThumbUrl,
        thumbImg: null,
      };
    });

    // BEST 썸네일 병렬 로드 (실패하거나 없으면 깔끔히 생략)
    await Promise.all(
      rawRows.map(async (row) => {
        if (row.bestThumbUrl) {
          row.thumbImg = await loadCanvasImage(row.bestThumbUrl);
        }
      })
    );

    const rows = rawRows;

    const pages =
      pageCount === 1
        ? [{ index: 1, total: 1, items: rows }]
        : [
            { index: 1, total: 2, items: rows.slice(0, Math.ceil(rows.length / 2)) },
            { index: 2, total: 2, items: rows.slice(Math.ceil(rows.length / 2)) },
          ];

    const isDark = theme !== 'ivory';
    const palette = isDark
      ? {
          bgTop: '#14110D',
          bgBottom: '#070605',
          frameOuter: 'rgba(207, 168, 73, 0.45)',
          frameInner: 'rgba(207, 168, 73, 0.18)',
          cardBg: 'rgba(255, 255, 255, 0.032)',
          cardBorder: 'rgba(207, 168, 73, 0.22)',
          thumbBorder: 'rgba(226, 190, 96, 0.45)',
          goldLight: '#FFF6D8',
          goldMain: '#E2BE60',
          goldDeep: '#B38926',
          textMain: '#F8F4EB',
          textSub: '#F8F4EB',
          textMuted: '#887E6D',
          bestBg: 'rgba(207, 168, 73, 0.22)',
          bestText: '#F6E4AD',
          worstBg: 'rgba(168, 36, 58, 0.38)',
          worstText: '#FFD8E0',
        }
      : {
          bgTop: '#FAF6EE',
          bgBottom: '#F1E9DA',
          frameOuter: 'rgba(154, 118, 36, 0.5)',
          frameInner: 'rgba(154, 118, 36, 0.2)',
          cardBg: 'rgba(255, 255, 255, 0.72)',
          cardBorder: 'rgba(154, 118, 36, 0.24)',
          thumbBorder: 'rgba(154, 118, 36, 0.4)',
          goldLight: '#8E6816',
          goldMain: '#A67C1E',
          goldDeep: '#6B4E0E',
          textMain: '#191612',
          textSub: '#191612',
          textMuted: '#867B6B',
          bestBg: 'rgba(176, 134, 38, 0.16)',
          bestText: '#7D5B11',
          worstBg: 'rgba(146, 30, 48, 0.14)',
          worstText: '#8E1B2E',
        };

    return pages.map((page) => {
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');

      // 1. Background
      const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
      bgGrad.addColorStop(0, palette.bgTop);
      bgGrad.addColorStop(1, palette.bgBottom);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      if (isDark) {
        const spotTop = ctx.createRadialGradient(W / 2, 110, 20, W / 2, 110, 560);
        spotTop.addColorStop(0, 'rgba(226, 190, 96, 0.16)');
        spotTop.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = spotTop;
        ctx.fillRect(0, 0, W, H);

        const spotBot = ctx.createRadialGradient(W / 2, H - 80, 20, W / 2, H - 80, 520);
        spotBot.addColorStop(0, 'rgba(106, 19, 34, 0.22)');
        spotBot.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = spotBot;
        ctx.fillRect(0, 0, W, H);
      }

      // 2. Double Hairline Gala Frame
      ctx.strokeStyle = palette.frameOuter;
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, 34, 34, W - 68, H - 68, 28);
      ctx.stroke();

      ctx.strokeStyle = palette.frameInner;
      ctx.lineWidth = 1;
      drawRoundedRect(ctx, 48, 48, W - 96, H - 96, 20);
      ctx.stroke();

      // 3. Header (GRAMMY-inspired Wordmark)
      ctx.textAlign = 'center';
      ctx.fillStyle = palette.goldMain;
      ctx.font = '700 20px "Cinzel", Georgia, serif';
      ctx.fillText(`THE ${edition.number}TH ANNUAL  ·  ${edition.year}`, W / 2, 112);

      const titleGrad = ctx.createLinearGradient(0, 126, 0, 192);
      titleGrad.addColorStop(0, palette.goldLight);
      titleGrad.addColorStop(0.6, palette.goldMain);
      titleGrad.addColorStop(1, palette.goldDeep);
      ctx.fillStyle = titleGrad;
      ctx.font = '800 62px "Cinzel", Georgia, serif';
      ctx.fillText('GRANNY AWARDS', W / 2, 178);

      // Divider ornament
      ctx.strokeStyle = palette.frameOuter;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(W / 2 - 210, 208);
      ctx.lineTo(W / 2 - 26, 208);
      ctx.moveTo(W / 2 + 26, 208);
      ctx.lineTo(W / 2 + 210, 208);
      ctx.stroke();
      ctx.fillStyle = palette.goldMain;
      ctx.font = '600 18px Georgia, serif';
      ctx.fillText('✦', W / 2, 214);

      ctx.fillStyle = palette.textMuted;
      ctx.font = '600 18px "Cinzel", Georgia, serif';
      ctx.fillText(
        page.total > 1 ? `OFFICIAL WINNERS  (${page.index} / ${page.total})` : 'OFFICIAL WINNERS SUMMARY',
        W / 2,
        248
      );

      // 4. Category Cards
      const startY = 278;
      const bottomMargin = 104;
      const availH = H - startY - bottomMargin;
      ctx.textAlign = 'left';

      if (pageCount === 1) {
        // 1장 전체 요약: 2열 x 5행 (BEST 썸네일 우측 배치 + BEST/WORST 동일 볼드 폰트)
        const cols = 2;
        const rowsCount = Math.ceil(page.items.length / cols);
        const gapX = 20;
        const gapY = 16;
        const padX = 72;
        const cardW = (W - padX * 2 - gapX) / cols;
        const cardH = (availH - gapY * (rowsCount - 1)) / rowsCount;

        page.items.forEach((item, i) => {
          const col = i % cols;
          const row = Math.floor(i / cols);
          const x = padX + col * (cardW + gapX);
          const y = startY + row * (cardH + gapY);

          ctx.fillStyle = palette.cardBg;
          ctx.strokeStyle = palette.cardBorder;
          ctx.lineWidth = 1.4;
          drawRoundedRect(ctx, x, y, cardW, cardH, 18);
          ctx.fill();
          ctx.stroke();

          const hasThumb = Boolean(item.thumbImg);
          const thumbW = 84;
          const thumbH = cardH - 28;
          if (hasThumb) {
            drawCoverImage(ctx, item.thumbImg, x + cardW - thumbW - 14, y + 14, thumbW, thumbH, 11, palette.thumbBorder);
          }

          const contentW = cardW - 36 - (hasThumb ? thumbW + 14 : 0);

          // Category heading
          ctx.fillStyle = palette.goldMain;
          ctx.font = '700 18px "Pretendard Variable", "Pretendard", -apple-system, sans-serif';
          const catLine = drawWrappedLines(ctx, `${String(item.num).padStart(2, '0')}. ${item.cat.icon} ${item.cat.name}`, contentW, 1)[0] || '';
          ctx.fillText(catLine, x + 18, y + 34);

          let cy = y + 68;
          const pillW = 68;
          const textX = x + 18 + pillW + 10;
          const textMaxW = contentW - pillW - 10;

          if (item.bestText) {
            const tag = item.cat.bestWorst ? 'BEST' : 'PICK';
            ctx.fillStyle = palette.bestBg;
            drawRoundedRect(ctx, x + 18, cy - 19, pillW, 24, 12);
            ctx.fill();
            ctx.fillStyle = palette.bestText;
            ctx.font = '800 12.5px "Pretendard Variable", "Pretendard", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(tag, x + 18 + pillW / 2, cy - 3);
            ctx.textAlign = 'left';

            ctx.fillStyle = palette.textMain;
            ctx.font = '700 20px "Pretendard Variable", "Pretendard", sans-serif';
            const lines = drawWrappedLines(ctx, item.bestText, textMaxW, item.worstText ? 2 : 3);
            lines.forEach((ln, li) => ctx.fillText(ln, textX, cy + li * 25));
            cy += Math.max(1, lines.length) * 25 + 14;
          }

          if (item.worstText) {
            ctx.fillStyle = palette.worstBg;
            drawRoundedRect(ctx, x + 18, cy - 19, pillW, 24, 12);
            ctx.fill();
            ctx.fillStyle = palette.worstText;
            ctx.font = '800 12.5px "Pretendard Variable", "Pretendard", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('WORST', x + 18 + pillW / 2, cy - 3);
            ctx.textAlign = 'left';

            ctx.fillStyle = palette.textMain;
            ctx.font = '700 20px "Pretendard Variable", "Pretendard", sans-serif';
            const lines = drawWrappedLines(ctx, item.worstText, textMaxW, 2);
            lines.forEach((ln, li) => ctx.fillText(ln, textX, cy + li * 25));
          }

          if (!item.bestText && !item.worstText) {
            ctx.fillStyle = palette.textMuted;
            ctx.font = '500 17px "Pretendard Variable", "Pretendard", sans-serif';
            ctx.fillText('미선정', x + 18, cy);
          }
        });
      } else {
        // 2장 분할 카드: 1열 x 5행 (우측 BEST 공식 썸네일 + BEST/WORST 동일 크기·볼드체)
        const count = page.items.length;
        const gapY = 18;
        const padX = 76;
        const cardW = W - padX * 2;
        const cardH = (availH - gapY * (count - 1)) / count;

        page.items.forEach((item, i) => {
          const x = padX;
          const y = startY + i * (cardH + gapY);

          ctx.fillStyle = palette.cardBg;
          ctx.strokeStyle = palette.cardBorder;
          ctx.lineWidth = 1.5;
          drawRoundedRect(ctx, x, y, cardW, cardH, 20);
          ctx.fill();
          ctx.stroke();

          const hasThumb = Boolean(item.thumbImg);
          const thumbH = cardH - 32;
          const thumbW = Math.round(thumbH * 0.78);
          if (hasThumb) {
            drawCoverImage(ctx, item.thumbImg, x + cardW - thumbW - 20, y + 16, thumbW, thumbH, 13, palette.thumbBorder);
          }

          const innerW = cardW - 56 - (hasThumb ? thumbW + 22 : 0);

          ctx.fillStyle = palette.goldMain;
          ctx.font = '700 22px "Pretendard Variable", "Pretendard", -apple-system, sans-serif';
          ctx.fillText(`${String(item.num).padStart(2, '0')}.  ${item.cat.icon} ${item.cat.name}`, x + 28, y + 42);

          let cy = y + 86;
          const pillW = 108;
          const textX = x + 28 + pillW + 16;
          const textMaxW = innerW - pillW - 16;

          if (item.bestText) {
            const tag = item.cat.bestWorst ? '🏆 BEST' : '✦ PICK';
            ctx.fillStyle = palette.bestBg;
            drawRoundedRect(ctx, x + 28, cy - 23, pillW, 30, 15);
            ctx.fill();
            ctx.fillStyle = palette.bestText;
            ctx.font = '800 15px "Pretendard Variable", "Pretendard", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(tag, x + 28 + pillW / 2, cy - 3);
            ctx.textAlign = 'left';

            ctx.fillStyle = palette.textMain;
            ctx.font = '700 26px "Pretendard Variable", "Pretendard", sans-serif';
            const lines = drawWrappedLines(ctx, item.bestText, textMaxW, item.worstText ? 1 : 2);
            lines.forEach((ln, li) => ctx.fillText(ln, textX, cy + li * 33));
            cy += Math.max(1, lines.length) * 33 + 18;
          }

          if (item.worstText) {
            ctx.fillStyle = palette.worstBg;
            drawRoundedRect(ctx, x + 28, cy - 23, pillW, 30, 15);
            ctx.fill();
            ctx.fillStyle = palette.worstText;
            ctx.font = '800 15px "Pretendard Variable", "Pretendard", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('💀 WORST', x + 28 + pillW / 2, cy - 3);
            ctx.textAlign = 'left';

            ctx.fillStyle = palette.textMain;
            ctx.font = '700 26px "Pretendard Variable", "Pretendard", sans-serif';
            const lines = drawWrappedLines(ctx, item.worstText, textMaxW, 1);
            lines.forEach((ln, li) => ctx.fillText(ln, textX, cy + li * 33));
          }

          if (!item.bestText && !item.worstText) {
            ctx.fillStyle = palette.textMuted;
            ctx.font = '500 22px "Pretendard Variable", "Pretendard", sans-serif';
            ctx.fillText('아직 최종 선정되지 않았습니다', x + 28, cy);
          }
        });
      }

      // 5. Footer
      ctx.textAlign = 'center';
      ctx.fillStyle = palette.textMuted;
      ctx.font = '600 16px "Cinzel", Georgia, serif';
      ctx.fillText(`GRANNY AWARDS  ·  ${edition.year} ARCHIVE`, W / 2, H - 64);

      return {
        index: page.index,
        total: page.total,
        filename:
          page.total === 1
            ? `granny-awards-${edition.year}-summary.png`
            : `granny-awards-${edition.year}-part${page.index}.png`,
        dataUrl: canvas.toDataURL('image/png'),
      };
    });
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
    launchFireworks,
    generateInstagramCards,
    showToast,
    GRAMOPHONE_SVG,
    MINI_CREST_SVG,
  };
})();
