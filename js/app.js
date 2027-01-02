/**
 * Granny Awards v2 — Lightweight Yearly Nominee Vault & Hall of Fame
 * - 투표 기능 제거
 * - 1~7회(마감/지난 연도) 읽기 전용 잠금
 * - 어워즈 당일까지 후보 비밀 봉인 + 카운트다운 → 당일 자동/즉시 공개
 * - 후보 제출 시 제목 입력 → 관련 YouTube 자동 추천 & 선택 게시
 */
(function () {
  const Store = window.GrannyStore;
  const H = window.GrannyHelpers;

  const ui = {
    tab: 'home', // 'home' | 'submit' | 'archive' | 'manage'
    hasUserNavigated: false,
    homeCategoryId: 'all',
    archiveSubTab: 'edition', // 'edition' | 'category'
    archiveEditionId: 'ed-7',
    archiveCategoryId: null,
    archiveAwardFilter: 'all', // 'all' | 'best' | 'worst'
    archiveCatAwardFilter: 'best', // 'best' | 'worst' | 'all'
    archiveSearch: '',
    // Submit state
    submitCategoryId: null,
    submitAwardType: 'best', // 'best' | 'worst' | 'pick'
    submitTitle: '',
    submitSubtitle: '',
    submitBy: '',
    submitComment: '',
    submitLinkUrl: '',
    submitImageUrl: '',
    submitYoutubeTitle: '',
    submitSelectedYtId: '',
    submitManualYtInput: '',
    ytLoading: false,
    ytResults: [],
    ytQueryUsed: '',
    showCustomMedia: false,
    instaPageCount: 2, // 1 | 2
    instaTheme: 'dark', // 'dark' | 'ivory'
    instaCards: [],
    instaLoading: false,
    modal: null,
  };

  let ytDebounceTimer = null;
  let countdownInterval = null;

  function getActiveEdition(state) {
    return (
      state.editions.find((e) => e.id === state.settings.activeEditionId) ||
      state.editions[0] ||
      null
    );
  }

  function getArchivedEditions(state) {
    return state.editions.filter((e) => Store.isEditionLocked(e));
  }

  function ensureSelections(state) {
    const firstCatId = state.categories[0]?.id || null;
    if (!ui.submitCategoryId || !state.categories.some((c) => c.id === ui.submitCategoryId)) {
      ui.submitCategoryId = firstCatId;
    }
    if (!ui.archiveCategoryId || !state.categories.some((c) => c.id === ui.archiveCategoryId)) {
      ui.archiveCategoryId = firstCatId;
    }
    const archived = getArchivedEditions(state);
    if (archived.length > 0 && !archived.some((e) => e.id === ui.archiveEditionId)) {
      ui.archiveEditionId = archived[0].id;
    }
    if (!ui.submitBy && Store.getProfile().name) {
      ui.submitBy = Store.getProfile().name;
    }
  }

  // ==================== SHARED RENDERERS ====================
  function renderAwardRibbon(entry) {
    if (entry.awardType === 'worst') {
      return '<span class="winner-ribbon worst">💀 WORST</span>';
    }
    if (entry.awardType === 'pick' && entry.isWinner) {
      return '<span class="winner-ribbon pick">✦ PICK</span>';
    }
    if (entry.isWinner) {
      return '<span class="winner-ribbon">🏆 BEST</span>';
    }
    return '';
  }

  function renderPosterHtml(entry, category) {
    const safeImg = H.sanitizeUrl(entry.imageUrl);
    const ribbon = renderAwardRibbon(entry);
    const fallbackHtml = `
      <div class="poster-fallback">
        <div class="poster-fallback-icon">${H.escapeHtml(category?.icon || '🏆')}</div>
        <div class="poster-fallback-label">GRANNY</div>
      </div>
    `;
    if (safeImg) {
      return `
        <div class="entry-poster">
          <img src="${H.escapeHtml(safeImg)}" alt="${H.escapeHtml(entry.title)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" />
          <div class="poster-fallback" style="display:none;">
            <div class="poster-fallback-icon">${H.escapeHtml(category?.icon || '🏆')}</div>
            <div class="poster-fallback-label">GRANNY</div>
          </div>
          ${ribbon}
        </div>
      `;
    }
    return `
      <div class="entry-poster">
        ${fallbackHtml}
        ${ribbon}
      </div>
    `;
  }

  function renderEntryCard(entry, state, options = {}) {
    const cat = state.categories.find((c) => c.id === entry.categoryId);
    const ed = state.editions.find((e) => e.id === entry.editionId);
    const linkBadge = H.detectLinkBadge(entry.linkUrl);
    const safeLink = H.sanitizeUrl(entry.linkUrl);
    const catDisplay = entry.customCategory
      ? entry.customCategory
      : `${cat?.icon || '🏆'} ${cat?.name || '미분류'}`;
    const cardClass =
      entry.awardType === 'worst'
        ? 'is-worst'
        : entry.isWinner
        ? 'is-winner'
        : '';

    const inlinePill =
      entry.awardType === 'worst'
        ? '<span class="award-inline-pill worst">💀 WORST</span>'
        : entry.awardType === 'pick'
        ? '<span class="award-inline-pill pick">✦ PICK</span>'
        : entry.isWinner
        ? '<span class="award-inline-pill best">🏆 BEST</span>'
        : '';

    const showLiveActions = Boolean(options.ceremonyActions);
    const isWorstEntry = entry.awardType === 'worst';
    const pickBtnClass = entry.isWinner
      ? isWorstEntry
        ? 'btn-worst-selected'
        : 'btn-gold'
      : 'btn-outline';
    const pickBtnLabel = entry.isWinner
      ? isWorstEntry
        ? '💀 WORST 최종 선정됨 ✓'
        : '🏆 최종 선정됨 ✓'
      : isWorstEntry
      ? '💀 WORST 최종 선정'
      : '🏆 최종 선정';

    return `
      <article class="entry-card ${cardClass}" data-action="open-entry" data-entry-id="${H.escapeHtml(entry.id)}">
        ${renderPosterHtml(entry, cat)}
        <div class="entry-body">
          <div>
            <div class="entry-cat-line">
              <span class="entry-cat-tag">${H.escapeHtml(catDisplay)}</span>
              <div style="display:flex;align-items:center;gap:5px;flex-shrink:0;">
                ${inlinePill}
                ${
                  options.showEditionBadge && ed
                    ? `<span class="entry-edition-pill">${ed.number}회 · ${ed.year}</span>`
                    : ''
                }
              </div>
            </div>
            <h3 class="entry-title">${H.escapeHtml(entry.title)}</h3>
            ${entry.subtitle ? `<p class="entry-sub">${H.escapeHtml(entry.subtitle)}</p>` : ''}
            ${entry.comment ? `<p class="entry-comment">“${H.escapeHtml(entry.comment)}”</p>` : ''}
          </div>
          ${
            showLiveActions
              ? `
            <div class="entry-footer" style="margin-top:2px;">
              ${
                entry.submittedBy
                  ? `<span class="recommender-tag">추천 <strong>${H.escapeHtml(entry.submittedBy)}</strong></span>`
                  : '<span></span>'
              }
            </div>
            <div class="ceremony-card-actions">
              ${
                linkBadge && safeLink
                  ? `<a class="btn btn-ghost" href="${H.escapeHtml(safeLink)}" target="_blank" rel="noopener noreferrer" data-stop-card="true">${H.escapeHtml(linkBadge.icon)} ${H.escapeHtml(linkBadge.label)}</a>`
                  : ''
              }
              <button type="button" class="btn ceremony-pick-btn ${pickBtnClass}" data-action="toggle-winner" data-entry-id="${H.escapeHtml(entry.id)}">
                ${pickBtnLabel}
              </button>
            </div>
          `
              : `
            <div class="entry-footer">
              ${
                entry.submittedBy
                  ? `<span class="recommender-tag">추천 <strong>${H.escapeHtml(entry.submittedBy)}</strong></span>`
                  : '<span></span>'
              }
              ${
                linkBadge && safeLink
                  ? `<a class="link-pill" href="${H.escapeHtml(safeLink)}" target="_blank" rel="noopener noreferrer" data-stop-card="true">${H.escapeHtml(linkBadge.icon)} ${H.escapeHtml(linkBadge.label)}</a>`
                  : ''
              }
            </div>
          `
          }
        </div>
      </article>
    `;
  }

  // ==================== TOPBAR & BOTTOM NAV ====================
  function renderTopbar(state, syncStatus) {
    const activeEd = getActiveEdition(state);
    const isLive = syncStatus.mode === 'supabase' && syncStatus.connected;
    const isMember = Store.isMember();
    return `
      <button class="brand-lockup" data-action="nav" data-tab="home">
        <span class="brand-crest">${H.MINI_CREST_SVG}</span>
        <span class="brand-text-wrap">
          <span class="brand-title">GRANNY AWARDS</span>
          <span class="brand-sub">${activeEd ? `${activeEd.number}TH ANNUAL · ${activeEd.year}` : 'HALL OF FAME'}</span>
        </span>
      </button>
      <div class="topbar-right">
        ${
          isMember
            ? `
          <button class="icon-pill-btn ${ui.tab === 'manage' ? 'active' : ''}" data-action="nav" data-tab="manage" aria-label="관리">
            <span class="sync-dot ${isLive ? 'live' : ''}"></span>
            <span>⚙️ 관리</span>
          </button>
        `
            : `
          <button class="icon-pill-btn" data-action="open-member-modal" aria-label="멤버 입장">
            <span>🔒 멤버 입장</span>
          </button>
        `
        }
      </div>
    `;
  }

  function renderBottomNav(state) {
    const activeEd = getActiveEdition(state);
    const isMember = Store.isMember();
    const navEl = document.getElementById('bottom-nav');
    if (navEl) navEl.classList.toggle('two-col', !isMember);

    if (!isMember) {
      return `
        <button class="nav-item ${ui.tab === 'home' ? 'active' : ''}" data-action="nav" data-tab="home">
          <span style="font-size:19px;line-height:1;">🏛️</span>
          <span>${activeEd ? `제${activeEd.number}회` : '올해'}</span>
        </button>
        <button class="nav-item ${ui.tab === 'archive' ? 'active' : ''}" data-action="nav" data-tab="archive">
          <span style="font-size:19px;line-height:1;">🏆</span>
          <span>아카이브</span>
        </button>
      `;
    }

    return `
      <button class="nav-item ${ui.tab === 'home' ? 'active' : ''}" data-action="nav" data-tab="home">
        <span style="font-size:19px;line-height:1;">🏛️</span>
        <span>${activeEd ? `제${activeEd.number}회` : '올해'}</span>
      </button>
      <button class="nav-item nav-item-center ${ui.tab === 'submit' ? 'active' : ''}" data-action="nav" data-tab="submit" aria-label="후보 제출">
        <span class="nav-center-fab">+</span>
        <span>후보 제출</span>
      </button>
      <button class="nav-item ${ui.tab === 'archive' ? 'active' : ''}" data-action="nav" data-tab="archive">
        <span style="font-size:19px;line-height:1;">🏆</span>
        <span>아카이브</span>
      </button>
    `;
  }

  // ==================== TAB 1: HOME (올해 시상식 — 비밀 봉인 vs 어워즈 공개) ====================
  function renderHome(state) {
    const activeEd = getActiveEdition(state);
    if (!activeEd) {
      return `<div class="empty-box">등록된 시상식 회차가 없습니다.</div>`;
    }

    const locked = Store.isEditionLocked(activeEd);
    const revealed = Store.isEditionRevealed(activeEd);
    const isMember = Store.isMember();
    const entries = state.entries.filter((e) => e.editionId === activeEd.id);
    const countdown = !revealed ? H.getCountdownParts(activeEd.revealAt) : null;

    const statusBadgeText = locked
      ? '🔒 아카이브 마감됨'
      : revealed
      ? '✨ 어워즈 데이 · 후보 전체 공개'
      : '🔒 비밀 봉인 중 · 어워즈 날 공개';

    const heroHtml = `
      <section class="hero-gala">
        <div class="hero-status-pill ${revealed ? 'revealed' : ''}">${statusBadgeText}</div>
        <div class="hero-emblem">${H.GRAMOPHONE_SVG}</div>
        <p class="hero-kicker">THE ${activeEd.number}TH ANNUAL</p>
        <h1 class="hero-wordmark">GRANNY</h1>
        <div class="hero-wordmark-sub">AWARDS</div>
        <div class="hero-ornament">✦</div>
        <p class="hero-tagline">${H.escapeHtml(activeEd.tagline || '올해 우리를 사로잡은 최고의 콘텐츠')}</p>
        <div class="hero-meta-row">
          <span class="hero-meta-chip">📅 ${H.escapeHtml(activeEd.eventDate || `${activeEd.year}`)}</span>
          ${activeEd.location ? `<span class="hero-meta-chip">📍 ${H.escapeHtml(activeEd.location)}</span>` : ''}
          <span class="hero-meta-chip">✉️ 접수된 후보 ${entries.length}편</span>
        </div>

        ${
          !revealed && countdown
            ? `
          <div class="countdown-panel">
            <div class="countdown-label">어워즈 공개 (${H.escapeHtml(H.formatRevealLabel(activeEd.revealAt))}) 까지</div>
            <div class="countdown-grid" id="live-countdown-grid">
              <div class="countdown-cell"><div class="countdown-num" data-cd="days">${countdown.days}</div><div class="countdown-unit">DAYS</div></div>
              <div class="countdown-cell"><div class="countdown-num" data-cd="hours">${countdown.hours}</div><div class="countdown-unit">HRS</div></div>
              <div class="countdown-cell"><div class="countdown-num" data-cd="mins">${countdown.mins}</div><div class="countdown-unit">MIN</div></div>
              <div class="countdown-cell"><div class="countdown-num" data-cd="secs">${countdown.secs}</div><div class="countdown-unit">SEC</div></div>
            </div>
          </div>
        `
            : ''
        }

        <div class="hero-actions">
          ${
            isMember
              ? `
                ${
                  !locked
                    ? `<button class="btn btn-gold btn-block" data-action="nav" data-tab="submit">+ 올해 후보 비밀 제출하기</button>`
                    : `<button class="btn btn-outline btn-block" data-action="nav" data-tab="manage">✨ 내년 새 시상식 열기</button>`
                }
                ${
                  !locked && !revealed
                    ? `<button class="btn btn-crimson btn-sm btn-block" data-action="toggle-manual-reveal">🔓 어워즈 시작! 지금 바로 봉인 해제하기</button>`
                    : ''
                }
              `
              : `
                <button class="btn btn-gold btn-block" data-action="nav" data-tab="archive">🏆 역대 1~7회 아카이브 구경하기</button>
              `
          }
        </div>
      </section>
    `;

    // ---- 비밀 봉인 상태: 제목·추천인 숨기고 부문별 봉투 현황 + 내가 제출한 후보(수정 가능) 표시 ----
    if (!revealed) {
      const myEntries = isMember ? entries.filter((e) => Store.isMySubmission(e.id)) : [];
      const vaultCards = state.categories
        .map((cat) => {
          const catEntries = entries.filter((e) => e.categoryId === cat.id);
          const hasMine = catEntries.some((e) => Store.isMySubmission(e.id));
          return `
            <button class="vault-card ${catEntries.length > 0 ? 'has-entries' : ''}" data-action="${isMember ? 'submit-for-category' : 'open-member-modal'}" data-cat-id="${H.escapeHtml(cat.id)}">
              <div class="vault-card-top">
                <span style="font-size:21px;line-height:1;">${H.escapeHtml(cat.icon)}</span>
                <span class="vault-wax-mini">${catEntries.length > 0 ? 'G' : isMember ? '+' : '🔒'}</span>
              </div>
              <div class="vault-cat-name">${H.escapeHtml(cat.name)}</div>
              <div class="vault-count-line">
                <span>${catEntries.length > 0 ? `🔒 봉인 ${catEntries.length}편` : '아직 비어있음'}</span>
                ${isMember && hasMine ? '<span style="font-size:10px;color:var(--success);">내 제출 ✓</span>' : ''}
              </div>
            </button>
          `;
        })
        .join('');

      const mySectionHtml =
        isMember && myEntries.length > 0
          ? `
            <div class="section-header">
              <div>
                <p class="section-kicker">ONLY VISIBLE TO YOU</p>
                <h2 class="section-title">✉️ 내가 제출한 후보 (${myEntries.length}편)</h2>
              </div>
              <span style="font-size:11.5px;color:var(--text-muted);">터치해서 수정</span>
            </div>
            <div class="card-stack">${myEntries.map((e) => renderEntryCard(e, state)).join('')}</div>
          `
          : '';

      return `
        ${heroHtml}
        <div class="vault-notice-banner">
          <span style="font-size:16px;">✉️</span>
          <div>
            <strong style="color:var(--gold-champagne);">${isMember ? '비밀 제출 진행 중' : '외부 공개 · 보기 전용 모드'}</strong><br/>
            ${
              isMember
                ? '후보는 누구나 미리 제출할 수 있지만, 누가 무엇을 올렸는지는 <strong>어워즈 공개 시각</strong>이 될 때까지 비밀로 봉인됩니다. 내가 제출한 후보는 아래에서 언제든 수정할 수 있어요!'
                : '지금은 외부 공개용 보기 전용 화면입니다. 제8회 후보는 <strong>어워즈 공개 시각</strong>에 열리며, 멤버라면 우측 상단 <strong>🔒 멤버 입장</strong>으로 후보를 제출할 수 있어요.'
            }
          </div>
        </div>
        <div class="section-header first">
          <div>
            <p class="section-kicker">SEALED NOMINATION VAULT</p>
            <h2 class="section-title">부문별 봉인 현황 (${state.categories.length}개)</h2>
          </div>
        </div>
        <div class="vault-grid">${vaultCards}</div>
        ${mySectionHtml}
      `;
    }

    // ---- 어워즈 공개 상태: 부문별 깔끔 정리 + 유튜브 바로 보기 + 원탭 최종 선정(폭죽) + 인스타 요약 생성 ----
    const canCrown = isMember && !locked;
    const crownedCatsCount = state.categories.filter((c) =>
      entries.some((e) => e.categoryId === c.id && e.isWinner)
    ).length;
    const totalWinnersCount = entries.filter((e) => e.isWinner).length;
    const progressPct = Math.round((crownedCatsCount / Math.max(1, state.categories.length)) * 100);

    const categoryChips = [
      `<button class="chip ${ui.homeCategoryId === 'all' ? 'active' : ''}" data-action="home-cat" data-cat-id="all">전체 부문 <span class="chip-badge">${entries.length}</span></button>`,
      ...state.categories.map((cat) => {
        const catEntries = entries.filter((e) => e.categoryId === cat.id);
        const hasWin = catEntries.some((e) => e.isWinner);
        return `
          <button class="chip ${ui.homeCategoryId === cat.id ? 'active' : ''}" data-action="home-cat" data-cat-id="${H.escapeHtml(cat.id)}">
            ${hasWin ? '✓ ' : ''}${H.escapeHtml(cat.icon)} ${H.escapeHtml(cat.name)} <span class="chip-badge">${catEntries.length}</span>
          </button>
        `;
      }),
    ].join('');

    const renderCategorySection = (cat, idx) => {
      const catEntries = entries.filter((e) => e.categoryId === cat.id);
      const bestEntries = catEntries.filter((e) => e.awardType !== 'worst');
      const worstEntries = catEntries.filter((e) => e.awardType === 'worst');
      const winnerCount = catEntries.filter((e) => e.isWinner).length;

      let cardsHtml = '';
      if (catEntries.length === 0) {
        cardsHtml = `
          <div class="empty-box" style="padding:20px 14px;">
            <p style="margin:0;font-size:13px;">제출된 후보가 없어요.</p>
          </div>
        `;
      } else if (cat.bestWorst && bestEntries.length > 0 && worstEntries.length > 0) {
        cardsHtml = `
          <div class="ceremony-sublabel best">🏆 BEST 후보 (${bestEntries.length})</div>
          <div class="card-stack">${bestEntries.map((e) => renderEntryCard(e, state, { ceremonyActions: canCrown })).join('')}</div>
          <div class="ceremony-sublabel worst" style="margin-top:14px;">💀 WORST 후보 (${worstEntries.length})</div>
          <div class="card-stack">${worstEntries.map((e) => renderEntryCard(e, state, { ceremonyActions: canCrown })).join('')}</div>
        `;
      } else {
        cardsHtml = `<div class="card-stack">${catEntries.map((e) => renderEntryCard(e, state, { ceremonyActions: canCrown })).join('')}</div>`;
      }

      return `
        <section class="ceremony-cat-block">
          <div class="ceremony-cat-banner">
            <div>
              <div class="ceremony-cat-num">CATEGORY ${String(idx + 1).padStart(2, '0')}</div>
              <h3 class="ceremony-cat-title">${H.escapeHtml(cat.icon)} ${H.escapeHtml(cat.name)}</h3>
            </div>
            <span class="entry-edition-pill" style="${winnerCount > 0 ? 'color:var(--success);border-color:rgba(95,180,132,0.45);' : ''}">
              ${winnerCount > 0 ? `🏆 ${winnerCount}건 선정` : `후보 ${catEntries.length}편`}
            </span>
          </div>
          ${cardsHtml}
        </section>
      `;
    };

    const categoriesToRender =
      ui.homeCategoryId === 'all'
        ? state.categories.map((cat, idx) => ({ cat, idx }))
        : state.categories
            .map((cat, idx) => ({ cat, idx }))
            .filter(({ cat }) => cat.id === ui.homeCategoryId);

    return `
      ${heroHtml}

      <section class="ceremony-progress-card">
        <div class="ceremony-progress-top">
          <div>
            <div style="font-size:13px;font-weight:700;color:var(--gold-champagne);">🏆 제${activeEd.number}회 최종 선정 현황</div>
            <div style="font-size:11.5px;color:var(--text-muted);margin-top:2px;">${crownedCatsCount} / ${state.categories.length} 부문 선정 완료 · 총 ${totalWinnersCount}건 확정</div>
          </div>
          ${
            isMember && !locked
              ? `<button class="btn btn-ghost btn-sm" data-action="toggle-manual-reveal">🔒 다시 봉인</button>`
              : ''
          }
        </div>
        <div class="ceremony-progress-bar">
          <div class="ceremony-progress-fill" style="width:${progressPct}%"></div>
        </div>
        <button class="btn btn-gold btn-block btn-sm" data-action="open-insta-modal" data-ed-id="${H.escapeHtml(activeEd.id)}">
          📸 인스타 피드 요약 이미지 만들기 (1~2장)
        </button>
      </section>

      <div class="section-header first">
        <div>
          <p class="section-kicker">UNVEILED BY CATEGORY</p>
          <h2 class="section-title">${activeEd.number}회 부문별 후보 & 최종 선정</h2>
        </div>
      </div>

      <div class="chip-scroll">${categoryChips}</div>

      ${categoriesToRender.map(({ cat, idx }) => renderCategorySection(cat, idx)).join('')}
    `;
  }

  // ==================== TAB 2: SUBMIT NOMINEE (+ YouTube Auto-Search) ====================
  function renderSubmitTab(state) {
    const activeEd = getActiveEdition(state);
    if (!activeEd || Store.isEditionLocked(activeEd)) {
      return `
        <div class="empty-box" style="margin-top:24px;">
          <div style="font-size:34px;margin-bottom:10px;">🔒</div>
          <h3 style="margin:0 0 6px;color:var(--gold-champagne);">현재 진행 중인 시상식이 마감되었습니다</h3>
          <p style="font-size:13px;margin:0 0 16px;">새해 시상식을 열면 친구들이 다시 후보를 제출할 수 있어요.</p>
          <button class="btn btn-gold btn-sm" data-action="nav" data-tab="manage">⚙️ 관리에서 새 회차 열기</button>
        </div>
      `;
    }

    const revealed = Store.isEditionRevealed(activeEd);

    return `
      <div class="section-header first">
        <div>
          <p class="section-kicker">THE ${activeEd.number}TH NOMINATION</p>
          <h2 class="section-title">제${activeEd.number}회 후보 제출</h2>
        </div>
      </div>

      ${
        !revealed
          ? `
        <div class="vault-notice-banner">
          <span>🔒</span>
          <div>제출한 후보는 <strong>${H.escapeHtml(H.formatRevealLabel(activeEd.revealAt))}</strong> 어워즈 공개 전까지 다른 친구들에게 보이지 않도록 비밀 봉인됩니다.</div>
        </div>
      `
          : ''
      }

      <form class="form-card" id="submit-nominee-form">
        <div class="field">
          <label for="sub-category">부문 선택</label>
          <select class="select" id="sub-category" name="categoryId">
            ${state.categories
              .map(
                (cat) =>
                  `<option value="${H.escapeHtml(cat.id)}" ${cat.id === ui.submitCategoryId ? 'selected' : ''}>${H.escapeHtml(cat.icon)} ${H.escapeHtml(cat.name)}</option>`
              )
              .join('')}
          </select>
        </div>

        ${
          state.categories.find((c) => c.id === ui.submitCategoryId)?.bestWorst
            ? `
          <div class="field">
            <label>후보 구분</label>
            <div class="segmented" style="margin-bottom:0;">
              <button type="button" class="seg-btn ${ui.submitAwardType !== 'worst' ? 'active' : ''}" data-action="set-submit-award-type" data-type="best">🏆 BEST 후보</button>
              <button type="button" class="seg-btn ${ui.submitAwardType === 'worst' ? 'active' : ''}" data-action="set-submit-award-type" data-type="worst">💀 WORST 후보</button>
            </div>
          </div>
        `
            : ''
        }

        <div class="field">
          <label for="sub-title">
            <span>작품 / 콘텐츠 제목 *</span>
            <span class="field-hint">입력하면 유튜브 영상 자동 추천</span>
          </label>
          <div style="display:flex;gap:7px;">
            <input
              class="input"
              id="sub-title"
              name="title"
              type="text"
              value="${H.escapeHtml(ui.submitTitle)}"
              placeholder="예: 파묘, 흑백요리사, APT 로제..."
              autocomplete="off"
              required
            />
            <button type="button" class="btn btn-outline btn-sm" data-action="trigger-yt-search" style="flex-shrink:0;">🔍</button>
          </div>

          <div id="yt-picker-container">${renderYouTubePickerInner()}</div>
        </div>

        <div class="field">
          <label for="sub-by">추천인 닉네임 *</label>
          <input class="input" id="sub-by" name="submittedBy" type="text" value="${H.escapeHtml(ui.submitBy)}" placeholder="예: 혜람" required />
        </div>

        <div class="field">
          <label for="sub-comment">추천 한마디 <span class="field-hint">선택</span></label>
          <textarea class="textarea" id="sub-comment" name="comment" placeholder="올해 이 콘텐츠를 꼭 추천하고 싶은 이유를 짧게 적어주세요!">${H.escapeHtml(ui.submitComment)}</textarea>
        </div>

        <div>
          <button type="button" class="btn btn-ghost btn-sm" data-action="toggle-custom-media">
            ${ui.showCustomMedia ? '▲ 직접 링크 · 사진 옵션 접기' : '＋ 유튜브 외 링크 / 직접 사진 첨부 (선택)'}
          </button>
          ${
            ui.showCustomMedia
              ? `
            <div style="display:flex;flex-direction:column;gap:11px;margin-top:12px;padding-top:12px;border-top:1px solid var(--gold-border-soft);">
              <div class="field">
                <label for="sub-subtitle">부제 / 플랫폼</label>
                <input class="input" id="sub-subtitle" name="subtitle" type="text" value="${H.escapeHtml(ui.submitSubtitle)}" placeholder="예: Netflix · 감독/아티스트명" />
              </div>
              <div class="field">
                <label for="sub-link">직접 링크 URL</label>
                <input class="input" id="sub-link" name="linkUrl" type="url" value="${H.escapeHtml(ui.submitLinkUrl)}" placeholder="https://..." />
              </div>
              <div class="field">
                <label>직접 사진 첨부 <span class="field-hint">유튜브 썸네일 대신 사용</span></label>
                <label class="btn btn-outline btn-sm" style="align-self:flex-start;cursor:pointer;">
                  📷 사진첩에서 선택
                  <input type="file" id="sub-image-file" accept="image/*" style="display:none;" />
                </label>
              </div>
            </div>
          `
              : ''
          }
        </div>

        <button type="submit" class="btn btn-gold btn-block" style="margin-top:4px;">
          ${revealed ? '✨ 제' + activeEd.number + '회 후보 게시하기' : '🔒 비밀 봉투에 후보 제출하기'}
        </button>
      </form>

      ${(() => {
        const mySubs = state.entries.filter(
          (e) => e.editionId === activeEd.id && Store.isMySubmission(e.id)
        );
        if (mySubs.length === 0) return '';
        return `
          <div class="section-header">
            <div>
              <p class="section-kicker">MY SUBMISSIONS</p>
              <h2 class="section-title">✉️ 내가 제출한 후보 (${mySubs.length}편)</h2>
            </div>
            <span style="font-size:11.5px;color:var(--text-muted);">터치해서 수정</span>
          </div>
          <div class="card-stack">${mySubs.map((e) => renderEntryCard(e, state)).join('')}</div>
        `;
      })()}
    `;
  }

  function renderManualYouTubeFooter() {
    const q = (ui.submitTitle || '').trim();
    const searchUrl = q
      ? `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`
      : 'https://www.youtube.com';
    return `
      <div class="yt-manual-box">
        <div class="yt-manual-top">
          <span>원하는 영상이 없나요?</span>
          <a class="yt-direct-search-link" href="${searchUrl}" target="_blank" rel="noopener noreferrer">
            ▶ YouTube에서 직접 찾기 ↗
          </a>
        </div>
        <div class="yt-paste-row">
          <input
            class="input"
            id="yt-manual-url-input"
            type="url"
            value="${H.escapeHtml(ui.submitManualYtInput)}"
            placeholder="찾아온 유튜브 링크 붙여넣기 (자동 썸네일 적용)"
          />
          <button type="button" class="btn btn-outline btn-sm" data-action="apply-manual-yt" style="flex-shrink:0;">적용</button>
        </div>
      </div>
    `;
  }

  function renderYouTubePickerInner() {
    let selectedBanner = '';
    if (ui.submitSelectedYtId && ui.submitLinkUrl) {
      selectedBanner = `
        <div class="yt-selected-banner">
          ${
            ui.submitImageUrl
              ? `<img src="${H.escapeHtml(ui.submitImageUrl)}" alt="" style="width:68px;height:40px;object-fit:cover;border-radius:6px;flex-shrink:0;" />`
              : ''
          }
          <div style="flex:1;min-width:0;">
            <div style="font-size:10.5px;color:var(--gold-champagne);font-weight:700;">▶ 선택된 유튜브 링크 & 썸네일</div>
            <div style="font-size:12px;color:var(--text-ivory);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${H.escapeHtml(ui.submitYoutubeTitle || ui.submitLinkUrl)}</div>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" data-action="clear-yt-selection" style="padding:4px 8px;">✕</button>
        </div>
      `;
    }

    if (ui.ytLoading) {
      return `
        ${selectedBanner}
        <div class="yt-picker-box">
          <div style="font-size:12px;color:var(--text-muted);text-align:center;padding:10px 0;">🎬 관련 유튜브 영상을 찾는 중...</div>
          ${renderManualYouTubeFooter()}
        </div>
      `;
    }

    if (ui.ytResults.length > 0) {
      return `
        ${selectedBanner}
        <div class="yt-picker-box">
          <div class="yt-picker-header">
            <span>▶ 관련 유튜브 추천 (터치해서 선택)</span>
            <span style="font-weight:400;color:var(--text-muted);">${ui.ytResults.length}개</span>
          </div>
          <div class="yt-list">
            ${ui.ytResults
              .map((item) => {
                const isSel = ui.submitSelectedYtId === item.id;
                return `
                  <button type="button" class="yt-item ${isSel ? 'selected' : ''}" data-action="pick-yt" data-yt-id="${H.escapeHtml(item.id)}">
                    <div class="yt-thumb-wrap">
                      <img src="${H.escapeHtml(item.thumbnail)}" alt="" loading="lazy" />
                      ${item.duration ? `<span class="yt-duration">${H.escapeHtml(item.duration)}</span>` : ''}
                    </div>
                    <div class="yt-meta">
                      <div class="yt-title">${isSel ? '✓ ' : ''}${H.escapeHtml(item.title)}</div>
                      <div class="yt-channel">${H.escapeHtml(item.channel)}</div>
                    </div>
                  </button>
                `;
              })
              .join('')}
          </div>
          ${renderManualYouTubeFooter()}
        </div>
      `;
    }

    if (ui.ytQueryUsed && ui.submitTitle.trim().length >= 2) {
      return `
        ${selectedBanner}
        <div class="yt-picker-box">
          <div style="font-size:12px;color:var(--text-muted);text-align:center;padding:4px 0 2px;">
            자동 추천 결과가 없어요. 아래에서 직접 찾아 링크를 붙여넣어 주세요!
          </div>
          ${renderManualYouTubeFooter()}
        </div>
      `;
    }

    return `
      ${selectedBanner}
      <div class="yt-picker-box" style="padding:8px 10px;">
        ${renderManualYouTubeFooter()}
      </div>
    `;
  }

  function updateYouTubePickerDOM() {
    const el = document.getElementById('yt-picker-container');
    if (el) el.innerHTML = renderYouTubePickerInner();
  }

  async function runYouTubeSearch(query) {
    const clean = (query || '').trim();
    if (clean.length < 2) {
      ui.ytLoading = false;
      ui.ytResults = [];
      ui.ytQueryUsed = '';
      updateYouTubePickerDOM();
      return;
    }
    ui.ytLoading = true;
    ui.ytQueryUsed = clean;
    updateYouTubePickerDOM();

    try {
      const items = await H.searchYouTube(clean);
      if (ui.ytQueryUsed !== clean) return; // stale response
      ui.ytResults = items;
    } catch (_) {
      ui.ytResults = [];
    } finally {
      ui.ytLoading = false;
      updateYouTubePickerDOM();
    }
  }

  // ==================== TAB 3: ARCHIVE (1~7회 읽기 전용 명예의 전당) ====================
  function renderArchiveTab(state) {
    const archivedEditions = getArchivedEditions(state);
    const archivedIds = new Set(archivedEditions.map((e) => e.id));
    const query = (ui.archiveSearch || '').trim().toLowerCase();

    if (archivedEditions.length === 0) {
      return `<div class="empty-box" style="margin-top:20px;">아직 마감된 역대 아카이브가 없습니다.</div>`;
    }

    const minNum = archivedEditions[archivedEditions.length - 1]?.number || 1;
    const maxNum = archivedEditions[0]?.number || 7;

    return `
      <div class="section-header first">
        <div>
          <p class="section-kicker">HALL OF FAME · READ ONLY</p>
          <h2 class="section-title">역대 Granny 아카이브</h2>
        </div>
        <span class="locked-badge">🔒 ${minNum}~${maxNum}회 마감</span>
      </div>

      <div class="search-bar-wrap">
        <span class="search-icon">🔍</span>
        <input class="input" id="archive-search-input" type="search" value="${H.escapeHtml(ui.archiveSearch)}" placeholder="역대 수상작, 추천인, 키워드 검색..." />
      </div>

      <div class="segmented">
        <button class="seg-btn ${ui.archiveSubTab === 'edition' ? 'active' : ''}" data-action="archive-subtab" data-sub="edition">📅 회차별 (${minNum}~${maxNum}회)</button>
        <button class="seg-btn ${ui.archiveSubTab === 'category' ? 'active' : ''}" data-action="archive-subtab" data-sub="category">🏅 부문별 연대기</button>
      </div>

      ${
        query
          ? renderArchiveSearch(state, archivedIds, query)
          : ui.archiveSubTab === 'edition'
          ? renderArchiveByEdition(state, archivedEditions)
          : renderArchiveByCategory(state, archivedEditions)
      }
    `;
  }

  function renderArchiveSearch(state, archivedIds, query) {
    const matches = state.entries.filter((e) => {
      if (!archivedIds.has(e.editionId)) return false;
      const cat = state.categories.find((c) => c.id === e.categoryId);
      const hay = `${e.title} ${e.subtitle} ${e.submittedBy} ${e.comment} ${cat?.name || ''}`.toLowerCase();
      return hay.includes(query);
    });
    if (matches.length === 0) {
      return `<div class="empty-box">“${H.escapeHtml(ui.archiveSearch)}” 검색 결과가 없습니다.</div>`;
    }
    return `
      <div style="font-size:12px;color:var(--text-muted);margin-bottom:10px;">역대 아카이브 검색 결과 ${matches.length}건</div>
      <div class="card-stack">${matches.map((e) => renderEntryCard(e, state, { showEditionBadge: true })).join('')}</div>
    `;
  }

  function renderArchiveByEdition(state, archivedEditions) {
    const ed = archivedEditions.find((e) => e.id === ui.archiveEditionId) || archivedEditions[0];
    const entries = state.entries.filter((e) => e.editionId === ed.id);
    const bestEntries = entries.filter((e) => e.awardType !== 'worst');
    const worstEntries = entries.filter((e) => e.awardType === 'worst');

    const chips = archivedEditions
      .map(
        (item) => `
          <button class="chip ${item.id === ed.id ? 'active' : ''}" data-action="archive-ed" data-ed-id="${H.escapeHtml(item.id)}">
            ${item.number}회 <span class="chip-badge">${item.year}</span>
          </button>
        `
      )
      .join('');

    let bodyHtml = '';
    if (ui.archiveAwardFilter === 'best') {
      bodyHtml =
        bestEntries.length > 0
          ? `<div class="archive-group-header best first"><span>🏆 BEST & PICK 수상작</span><span>${bestEntries.length}개</span></div>
             <div class="card-stack">${bestEntries.map((e) => renderEntryCard(e, state)).join('')}</div>`
          : `<div class="empty-box">BEST 기록이 없습니다.</div>`;
    } else if (ui.archiveAwardFilter === 'worst') {
      bodyHtml =
        worstEntries.length > 0
          ? `<div class="archive-group-header worst first"><span>💀 WORST 수상작</span><span>${worstEntries.length}개</span></div>
             <div class="card-stack">${worstEntries.map((e) => renderEntryCard(e, state)).join('')}</div>`
          : `<div class="empty-box">WORST 기록이 없습니다.</div>`;
    } else {
      bodyHtml = `
        ${
          bestEntries.length > 0
            ? `<div class="archive-group-header best first"><span>🏆 BEST & PICK</span><span>${bestEntries.length}개</span></div>
               <div class="card-stack">${bestEntries.map((e) => renderEntryCard(e, state)).join('')}</div>`
            : ''
        }
        ${
          worstEntries.length > 0
            ? `<div class="archive-group-header worst"><span>💀 WORST</span><span>${worstEntries.length}개</span></div>
               <div class="card-stack">${worstEntries.map((e) => renderEntryCard(e, state)).join('')}</div>`
            : ''
        }
      `;
    }

    return `
      <div class="chip-scroll">${chips}</div>

      <div class="archive-edition-card">
        <div class="archive-edition-top">
          <div>
            <div style="font-family:var(--font-engraved);font-size:10.5px;color:var(--gold-main);letter-spacing:0.18em;">${ed.year} · ARCHIVED</div>
            <h3 style="font-family:var(--font-serif-kr);font-size:19px;margin:4px 0;">${H.escapeHtml(ed.title)}</h3>
            <p style="font-size:12.5px;color:var(--text-warm);margin:0;">${H.escapeHtml(ed.tagline || '')}</p>
          </div>
          <div class="archive-edition-num">#${ed.number}</div>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:11px;padding-top:10px;border-top:1px solid var(--gold-border-soft);flex-wrap:wrap;">
          <span style="font-size:11.5px;color:var(--text-muted);">🏆 BEST ${bestEntries.length} · 💀 WORST ${worstEntries.length}</span>
          <div style="display:flex;align-items:center;gap:6px;">
            <button class="btn btn-outline btn-sm" style="padding:4px 10px;font-size:11px;" data-action="open-insta-modal" data-ed-id="${H.escapeHtml(ed.id)}">📸 인스타 요약</button>
            <span class="locked-badge">🔒 마감</span>
          </div>
        </div>
      </div>

      <div class="segmented tri">
        <button class="seg-btn ${ui.archiveAwardFilter === 'all' ? 'active' : ''}" data-action="archive-award-filter" data-filter="all">전체 (${entries.length})</button>
        <button class="seg-btn ${ui.archiveAwardFilter === 'best' ? 'active' : ''}" data-action="archive-award-filter" data-filter="best">🏆 BEST (${bestEntries.length})</button>
        <button class="seg-btn ${ui.archiveAwardFilter === 'worst' ? 'active-worst' : ''}" data-action="archive-award-filter" data-filter="worst">💀 WORST (${worstEntries.length})</button>
      </div>

      ${bodyHtml}
    `;
  }

  function renderArchiveByCategory(state, archivedEditions) {
    const cat = state.categories.find((c) => c.id === ui.archiveCategoryId) || state.categories[0];
    const chips = state.categories
      .map(
        (c) => `
          <button class="chip ${c.id === cat?.id ? 'active' : ''}" data-action="archive-cat" data-cat-id="${H.escapeHtml(c.id)}">
            ${H.escapeHtml(c.icon)} ${H.escapeHtml(c.name)}
          </button>
        `
      )
      .join('');

    const allInCat = archivedEditions.flatMap((ed) =>
      state.entries.filter((e) => e.editionId === ed.id && e.categoryId === cat?.id)
    );
    const bestInCat = allInCat.filter((e) => e.awardType !== 'worst');
    const worstInCat = allInCat.filter((e) => e.awardType === 'worst');
    const hasBoth = bestInCat.length > 0 && worstInCat.length > 0;

    let bodyHtml = '';
    if (!hasBoth) {
      const groupClass = worstInCat.length > 0 && bestInCat.length === 0 ? 'worst' : 'best';
      const groupTitle =
        worstInCat.length > 0 && bestInCat.length === 0
          ? `💀 ${H.escapeHtml(cat?.name || '')} 연대기`
          : `✦ ${H.escapeHtml(cat?.name || '')} 연대기`;
      bodyHtml =
        allInCat.length > 0
          ? `<div class="archive-group-header ${groupClass} first"><span>${groupTitle}</span><span>${allInCat.length}개</span></div>
             <div class="card-stack">${allInCat.map((e) => renderEntryCard(e, state, { showEditionBadge: true })).join('')}</div>`
          : `<div class="empty-box">이 부문의 역대 기록이 없습니다.</div>`;
    } else {
      const activeMode = ui.archiveCatAwardFilter || 'best';
      const switcher = `
        <div class="segmented tri">
          <button class="seg-btn ${activeMode === 'best' ? 'active' : ''}" data-action="archive-cat-award-filter" data-filter="best">🏆 BEST (${bestInCat.length})</button>
          <button class="seg-btn ${activeMode === 'worst' ? 'active-worst' : ''}" data-action="archive-cat-award-filter" data-filter="worst">💀 WORST (${worstInCat.length})</button>
          <button class="seg-btn ${activeMode === 'all' ? 'active' : ''}" data-action="archive-cat-award-filter" data-filter="all">전체 (${allInCat.length})</button>
        </div>
      `;

      if (activeMode === 'best') {
        bodyHtml = `${switcher}
          <div class="archive-group-header best first"><span>🏆 ${H.escapeHtml(cat?.name || '')} BEST 연대기</span><span>${bestInCat.length}개</span></div>
          <div class="card-stack">${bestInCat.map((e) => renderEntryCard(e, state, { showEditionBadge: true })).join('')}</div>`;
      } else if (activeMode === 'worst') {
        bodyHtml = `${switcher}
          <div class="archive-group-header worst first"><span>💀 ${H.escapeHtml(cat?.name || '')} WORST 연대기</span><span>${worstInCat.length}개</span></div>
          <div class="card-stack">${worstInCat.map((e) => renderEntryCard(e, state, { showEditionBadge: true })).join('')}</div>`;
      } else {
        bodyHtml = `${switcher}
          <div class="archive-group-header best first"><span>🏆 BEST 연대기</span><span>${bestInCat.length}개</span></div>
          <div class="card-stack">${bestInCat.map((e) => renderEntryCard(e, state, { showEditionBadge: true })).join('')}</div>
          <div class="archive-group-header worst"><span>💀 WORST 연대기</span><span>${worstInCat.length}개</span></div>
          <div class="card-stack">${worstInCat.map((e) => renderEntryCard(e, state, { showEditionBadge: true })).join('')}</div>`;
      }
    }

    return `
      <div class="chip-scroll">${chips}</div>
      ${bodyHtml}
    `;
  }

  // ==================== TAB 4: MANAGE (매년 재사용 + 비밀공개 일시 + 동기화) ====================
  function renderManageTab(state, syncStatus) {
    const activeEd = getActiveEdition(state);
    const locked = Store.isEditionLocked(activeEd);
    const revealed = Store.isEditionRevealed(activeEd);
    const cfg = Store.getSupabaseConfig();
    const isLive = syncStatus.mode === 'supabase' && syncStatus.connected;

    return `
      <div class="section-header first">
        <div>
          <p class="section-kicker">ANNUAL HOST CONTROL</p>
          <h2 class="section-title">올해 시상식 설정 · 매년 관리</h2>
        </div>
      </div>

      <!-- 0. 친구 초대 링크 & 외부 공개 미리보기 -->
      ${
        Store.getPasscode()
          ? `
        <section class="manage-section">
          <h3 class="manage-title">🔑 외부 공개 & 친구 초대 링크</h3>
          <p class="manage-desc">
            일반 주소(<code>${H.escapeHtml(window.location.origin)}</code>)는 <strong>외부 공개용(보기 전용)</strong>으로 안전하게 보호됩니다. 친구들에게는 아래 초대 링크를 공유하거나 암호(<code>${H.escapeHtml(Store.getPasscode())}</code>)를 알려주세요!
          </p>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <button class="btn btn-gold btn-sm" data-action="copy-invite-link">🔗 친구 초대 링크 복사</button>
            <button class="btn btn-ghost btn-sm" data-action="logout-member">👀 외부 공개 미리보기</button>
          </div>
        </section>
      `
          : ''
      }

      <!-- 1. 어워즈 공개 일시 & 연간 마감 -->
      <section class="manage-section">
        <h3 class="manage-title">1. 제${activeEd?.number || 8}회 (${activeEd?.year || 2026}) 공개 & 마감</h3>
        <p class="manage-desc">
          지정한 어워즈 공개 일시가 되면 비밀 봉인이 자동으로 열립니다. 시상식이 끝난 뒤 마감 버튼을 누르면 과거 아카이브(읽기 전용)로 잠금됩니다.
        </p>

        ${
          activeEd && !locked
            ? `
          <form id="reveal-settings-form" style="display:flex;flex-direction:column;gap:10px;margin-bottom:12px;">
            <div class="field">
              <label for="cfg-reveal-at">어워즈 공개 일시 (비밀 봉인 해제 시각)</label>
              <input class="input" id="cfg-reveal-at" name="revealAt" type="datetime-local" value="${H.escapeHtml(activeEd.revealAt || '')}" />
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
              <input class="input" name="eventDate" value="${H.escapeHtml(activeEd.eventDate || '')}" placeholder="날짜 (2026.12.27)" />
              <input class="input" name="location" value="${H.escapeHtml(activeEd.location || '')}" placeholder="장소" />
            </div>
            <button type="submit" class="btn btn-gold btn-sm btn-block">공개 일시 · 정보 저장</button>
          </form>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <button class="btn ${revealed ? 'btn-ghost' : 'btn-crimson'} btn-sm" data-action="toggle-manual-reveal">
              ${revealed ? '🔒 다시 비밀 봉인' : '🔓 지금 즉시 공개'}
            </button>
            <button class="btn btn-outline btn-sm" data-action="close-current-edition">
              📜 제${activeEd.number}회 마감 & 잠금
            </button>
          </div>
        `
            : `
          <div style="font-size:12.5px;color:var(--gold-champagne);margin-bottom:10px;">
            🔒 현재 회차(${activeEd?.title || ''})는 마감되어 아카이브에 보관되었습니다.
          </div>
          ${
            activeEd
              ? `<button class="btn btn-gold btn-block btn-sm" data-action="reopen-current-edition">🔓 제${activeEd.number}회 후보 제출 다시 열기 (비밀 봉인)</button>`
              : ''
          }
        `
        }

        <button class="btn btn-outline btn-block btn-sm" style="margin-top:10px;" data-action="open-new-edition-modal">
          ✨ 내년 새 시상식 열기 (제${(state.editions[0]?.number || 8) + 1}회 · ${(state.editions[0]?.year || 2026) + 1})
        </button>
      </section>

      <!-- 2. 부문 관리 -->
      <section class="manage-section">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">
          <div>
            <h3 class="manage-title" style="margin:0;">2. 시상 부문 (${state.categories.length}개)</h3>
            <p class="manage-desc" style="margin:2px 0 0;">매년 쓰실 10개 부문을 자유롭게 수정·추가하세요.</p>
          </div>
          <button class="btn btn-outline btn-sm" data-action="open-category-modal">+ 추가</button>
        </div>
        ${state.categories
          .map(
            (cat) => `
              <div class="cat-manage-row">
                <div style="min-width:0;flex:1;">
                  <div style="font-size:13px;font-weight:600;">${H.escapeHtml(cat.icon)} ${H.escapeHtml(cat.name)}</div>
                </div>
                <div style="display:flex;gap:5px;">
                  <button class="btn btn-ghost btn-sm" data-action="edit-category" data-cat-id="${H.escapeHtml(cat.id)}">수정</button>
                  <button class="btn btn-danger btn-sm" data-action="delete-category" data-cat-id="${H.escapeHtml(cat.id)}">삭제</button>
                </div>
              </div>
            `
          )
          .join('')}
      </section>

      <!-- 3. 친구들과 실시간 공유 (Supabase) -->
      <section class="manage-section">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
          <h3 class="manage-title" style="margin:0;">3. 친구들과 실시간 공유</h3>
          <span class="entry-edition-pill" style="${isLive ? 'color:var(--success);' : ''}">
            ${isLive ? '● 실시간 연결됨' : '○ 로컬 모드'}
          </span>
        </div>
        <p class="manage-desc">Supabase URL과 Key를 연결하면 친구들이 각자 폰에서 제출한 비밀 후보가 실시간으로 모입니다.</p>
        <form id="supabase-connect-form" style="display:flex;flex-direction:column;gap:8px;">
          <input class="input" name="sbUrl" type="url" value="${H.escapeHtml(cfg?.url || '')}" placeholder="Supabase Project URL" />
          <input class="input" name="sbKey" type="text" value="${H.escapeHtml(cfg?.anonKey || '')}" placeholder="Supabase anon public key" />
          <div style="display:flex;gap:8px;">
            <button type="submit" class="btn btn-gold btn-sm" style="flex:1;">연결 & 동기화</button>
            ${isLive ? `<button type="button" class="btn btn-ghost btn-sm" data-action="disconnect-sb">해제</button>` : ''}
          </div>
        </form>
      </section>

      <!-- 4. 백업 / 올해 후보 초기화 -->
      <section class="manage-section">
        <h3 class="manage-title">4. 백업 및 초기화</h3>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
          <button class="btn btn-ghost btn-sm" data-action="export-json">⬇️ JSON 백업</button>
          <label class="btn btn-ghost btn-sm" style="cursor:pointer;">
            ⬆️ JSON 불러오기
            <input type="file" id="import-json-file" accept=".json,application/json" style="display:none;" />
          </label>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <button class="btn btn-danger btn-sm" data-action="clear-current">🧹 올해 후보만 비우기</button>
          <button class="btn btn-outline btn-sm" data-action="reset-samples">♻️ 샘플 복원</button>
        </div>
      </section>
    `;
  }

  // ==================== MODALS ====================
  function renderModal(state) {
    const backdrop = document.getElementById('modal-backdrop');
    const sheet = document.getElementById('modal-sheet');
    if (!ui.modal) {
      backdrop.classList.add('hidden');
      sheet.innerHTML = '';
      return;
    }

    backdrop.classList.remove('hidden');

    if (ui.modal.type === 'entry') {
      const entry = state.entries.find((e) => e.id === ui.modal.payload.entryId);
      if (!entry) {
        ui.modal = null;
        backdrop.classList.add('hidden');
        return;
      }
      const cat = state.categories.find((c) => c.id === entry.categoryId);
      const ed = state.editions.find((e) => e.id === entry.editionId);
      const locked = Store.isEditionLocked(ed);
      const revealed = Store.isEditionRevealed(ed);
      const isMember = Store.isMember();
      const linkBadge = H.detectLinkBadge(entry.linkUrl);
      const safeLink = H.sanitizeUrl(entry.linkUrl);

      const catDisplay = entry.customCategory
        ? entry.customCategory
        : `${cat?.icon || '🏆'} ${cat?.name || ''}`;

      if (isMember && ui.modal.payload.editing) {
        sheet.innerHTML = `
          <div class="modal-handle"></div>
          <div class="modal-header">
            <h3 class="modal-title">${ed ? `제${ed.number}회 (${ed.year}) 기록 수정` : '기록 수정'}</h3>
            <button class="icon-close-btn" data-action="close-modal">✕</button>
          </div>
          <form id="edit-entry-form" data-entry-id="${H.escapeHtml(entry.id)}" style="display:flex;flex-direction:column;gap:12px;">
            ${
              !locked
                ? `
              <div class="field">
                <label>부문</label>
                <select class="select" name="categoryId">
                  ${state.categories
                    .map(
                      (c) =>
                        `<option value="${H.escapeHtml(c.id)}" ${c.id === entry.categoryId ? 'selected' : ''}>${H.escapeHtml(c.icon)} ${H.escapeHtml(c.name)}</option>`
                    )
                    .join('')}
                </select>
              </div>
              <div class="field">
                <label>후보 구분</label>
                <select class="select" name="awardType">
                  <option value="best" ${entry.awardType === 'best' ? 'selected' : ''}>🏆 BEST 후보</option>
                  <option value="worst" ${entry.awardType === 'worst' ? 'selected' : ''}>💀 WORST 후보</option>
                  <option value="pick" ${entry.awardType === 'pick' ? 'selected' : ''}>✦ 단일 부문 (PICK)</option>
                </select>
              </div>
            `
                : ''
            }
            <div class="field">
              <label>작품 / 항목 제목 *</label>
              <input class="input" name="title" value="${H.escapeHtml(entry.title)}" required />
            </div>
            <div class="field">
              <label>부제 / 한 줄 정보 <span class="field-hint">아티스트·감독·플랫폼 등</span></label>
              <input class="input" name="subtitle" value="${H.escapeHtml(entry.subtitle || '')}" placeholder="예: Netflix · 감독/아티스트명" />
            </div>
            <div class="field">
              <label>보충설명 / 코멘트 <span class="field-hint">수상 이유, 추천 한마디 등</span></label>
              <textarea class="textarea" name="comment" placeholder="보충설명이나 한줄평을 적어주세요">${H.escapeHtml(entry.comment || '')}</textarea>
            </div>
            <div class="field">
              <label>관련 링크 URL <span class="field-hint">유튜브 링크 입력 시 썸네일 자동 반영</span></label>
              <input class="input" name="linkUrl" type="url" value="${H.escapeHtml(entry.linkUrl || '')}" placeholder="https://..." />
            </div>
            <div class="field">
              <label>대표 이미지 URL <span class="field-hint">선택</span></label>
              <input class="input" name="imageUrl" type="url" value="${H.escapeHtml(entry.imageUrl || '')}" placeholder="https://..." />
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:4px;">
              <button type="button" class="btn btn-ghost" data-action="cancel-edit-entry" data-entry-id="${H.escapeHtml(entry.id)}">취소</button>
              <button type="submit" class="btn btn-gold">저장하기</button>
            </div>
          </form>
        `;
        return;
      }

      sheet.innerHTML = `
        <div class="modal-handle"></div>
        <div class="modal-header">
          <h3 class="modal-title">${ed ? `제${ed.number}회 (${ed.year})` : '기록 상세'}</h3>
          <button class="icon-close-btn" data-action="close-modal">✕</button>
        </div>
        <div style="display:flex;gap:14px;margin-bottom:16px;">
          ${renderPosterHtml(entry, cat)}
          <div style="flex:1;min-width:0;">
            <div class="entry-cat-tag" style="margin-bottom:4px;">${H.escapeHtml(catDisplay)}</div>
            <h2 style="font-family:var(--font-serif-kr);font-size:19px;margin:0 0 4px;line-height:1.28;">${H.escapeHtml(entry.title)}</h2>
            ${entry.subtitle ? `<p style="font-size:12.5px;color:var(--text-muted);margin:0 0 8px;">${H.escapeHtml(entry.subtitle)}</p>` : ''}
            ${entry.submittedBy ? `<div style="font-size:12px;color:var(--text-warm);">추천인: <strong>${H.escapeHtml(entry.submittedBy)}</strong></div>` : ''}
          </div>
        </div>
        ${
          entry.comment
            ? `<div style="padding:13px 14px;border-radius:12px;background:var(--bg-surface-2);border:1px solid var(--gold-border-soft);font-size:13.5px;color:var(--text-ivory);margin-bottom:14px;">“${H.escapeHtml(entry.comment)}”</div>`
            : ''
        }
        ${
          linkBadge && safeLink
            ? `<a class="btn btn-outline btn-block" style="margin-bottom:12px;" href="${H.escapeHtml(safeLink)}" target="_blank" rel="noopener noreferrer">${H.escapeHtml(linkBadge.icon)} ${H.escapeHtml(entry.youtubeTitle || `${linkBadge.label}에서 보기`)}</a>`
            : ''
        }
        ${
          !isMember
            ? `<div style="text-align:center;font-size:11.5px;color:var(--text-muted);padding-top:4px;">🏆 GRANNY AWARDS 공식 아카이브</div>`
            : locked
            ? `
          <div style="display:flex;flex-direction:column;gap:8px;">
            <button class="btn btn-ghost btn-block btn-sm" data-action="start-edit-entry" data-entry-id="${H.escapeHtml(entry.id)}">✏️ 제목 · 보충설명 수정</button>
            <div style="text-align:center;font-size:11.5px;color:var(--text-muted);">🔒 마감된 회차 (신규 추가·삭제 불가)</div>
          </div>
        `
            : `
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${
              revealed
                ? `
              <button class="btn ${entry.isWinner ? 'btn-ghost' : 'btn-gold'} btn-block btn-sm" data-action="toggle-winner" data-entry-id="${H.escapeHtml(entry.id)}">
                ${entry.isWinner ? '🏆 수상작 선정 해제' : '🏆 올해 이 부문 수상작으로 선정'}
              </button>
            `
                : ''
            }
            <button class="btn ${revealed ? 'btn-ghost' : 'btn-gold'} btn-block btn-sm" data-action="start-edit-entry" data-entry-id="${H.escapeHtml(entry.id)}">✏️ 후보 내용 수정하기</button>
            <button class="btn btn-danger btn-block btn-sm" data-action="delete-entry" data-entry-id="${H.escapeHtml(entry.id)}">🗑️ 후보 삭제</button>
          </div>
        `
        }
      `;
      return;
    }

    if (ui.modal.type === 'insta-export') {
      const ed = state.editions.find((e) => e.id === ui.modal.payload.editionId) || getActiveEdition(state);
      const edEntries = state.entries.filter((e) => e.editionId === ed?.id);
      const winnersCount = edEntries.filter((e) => e.isWinner).length;
      const isArchived = ed && Store.isEditionLocked(ed);
      const canNativeShare = Boolean(navigator.canShare && navigator.share);

      sheet.innerHTML = `
        <div class="modal-handle"></div>
        <div class="modal-header">
          <h3 class="modal-title">📸 인스타 피드 요약 이미지</h3>
          <button class="icon-close-btn" data-action="close-modal">✕</button>
        </div>
        <p style="font-size:12.5px;color:var(--text-muted);margin:0 0 12px;">
          인스타그램 피드 최적 비율(<strong>4:5 · 1080×1350</strong>)로 제${ed?.number || 8}회 결과를 깔끔한 카드 이미지로 만들어 저장할 수 있어요.
          ${!isArchived && winnersCount === 0 ? '<br/><span style="color:var(--gold-champagne);">※ 아직 최종 선정 전이라 현재 후보 기준으로 미리보기를 표시합니다.</span>' : ''}
        </p>

        <div class="segmented" style="margin-bottom:8px;">
          <button class="seg-btn ${ui.instaPageCount === 2 ? 'active' : ''}" data-action="set-insta-pages" data-pages="2">📄 2장 분할 (1/2 · 2/2)</button>
          <button class="seg-btn ${ui.instaPageCount === 1 ? 'active' : ''}" data-action="set-insta-pages" data-pages="1">📃 1장 전체 요약</button>
        </div>
        <div class="segmented" style="margin-bottom:10px;">
          <button class="seg-btn ${ui.instaTheme === 'dark' ? 'active' : ''}" data-action="set-insta-theme" data-theme="dark">🖤 블랙 & 골드</button>
          <button class="seg-btn ${ui.instaTheme === 'ivory' ? 'active' : ''}" data-action="set-insta-theme" data-theme="ivory">🤍 아이보리</button>
        </div>

        ${
          ui.instaLoading
            ? `<div class="empty-box" style="padding:36px 16px;">✨ 고화질 인스타 이미지를 생성하는 중...</div>`
            : `
          <div class="insta-preview-stack">
            ${ui.instaCards
              .map(
                (card, idx) => `
                  <div class="insta-preview-card">
                    <img src="${card.dataUrl}" alt="${H.escapeHtml(card.filename)}" />
                    <div class="insta-preview-bar">
                      <span style="font-size:12px;color:var(--text-warm);font-weight:600;">
                        ${card.total > 1 ? `슬라이드 ${card.index} / ${card.total}` : '전체 요약 1장'} (1080×1350)
                      </span>
                      <div style="display:flex;gap:6px;">
                        ${
                          canNativeShare
                            ? `<button type="button" class="btn btn-outline btn-sm" data-action="share-insta-card" data-idx="${idx}">📤 공유</button>`
                            : ''
                        }
                        <button type="button" class="btn btn-gold btn-sm" data-action="download-insta-card" data-idx="${idx}">⬇️ 저장</button>
                      </div>
                    </div>
                  </div>
                `
              )
              .join('')}
          </div>
          ${
            ui.instaCards.length > 1
              ? `<button type="button" class="btn btn-gold btn-block btn-sm" data-action="download-all-insta">⬇️ 2장 모두 한 번에 저장하기</button>`
              : ''
          }
          <p style="font-size:11px;color:var(--text-muted);text-align:center;margin:10px 0 0;">
            💡 아이폰에서는 위 미리보기 이미지를 길게 눌러 “사진에 저장”할 수도 있어요.
          </p>
        `
        }
      `;
      return;
    }

    if (ui.modal.type === 'member-login') {
      sheet.innerHTML = `
        <div class="modal-handle"></div>
        <div class="modal-header">
          <h3 class="modal-title">🔒 멤버 입장</h3>
          <button class="icon-close-btn" data-action="close-modal">✕</button>
        </div>
        <p style="font-size:13px;color:var(--text-muted);margin:0 0 14px;">
          Granny Awards 멤버 전용 암호를 입력하면 올해 후보 제출과 관리 기능을 이용할 수 있어요.
        </p>
        <form id="member-login-form" style="display:flex;flex-direction:column;gap:12px;">
          <input class="input" name="passcode" type="password" inputmode="text" placeholder="멤버 암호 입력" autocomplete="off" required autofocus />
          <button type="submit" class="btn btn-gold btn-block">입장하기</button>
        </form>
      `;
      return;
    }

    if (ui.modal.type === 'new-edition') {
      const nextNum = (state.editions[0]?.number || 8) + 1;
      const nextYear = Math.max(new Date().getFullYear(), (state.editions[0]?.year || 2026) + 1);
      sheet.innerHTML = `
        <div class="modal-handle"></div>
        <div class="modal-header">
          <h3 class="modal-title">새 시상식 회차 열기</h3>
          <button class="icon-close-btn" data-action="close-modal">✕</button>
        </div>
        <form id="new-edition-form" style="display:flex;flex-direction:column;gap:12px;">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <div class="field"><label>회차 *</label><input class="input" name="number" type="number" value="${nextNum}" required /></div>
            <div class="field"><label>연도 *</label><input class="input" name="year" type="number" value="${nextYear}" required /></div>
          </div>
          <div class="field"><label>타이틀 *</label><input class="input" name="title" value="제${nextNum}회 Granny Awards" required /></div>
          <div class="field"><label>슬로건</label><input class="input" name="tagline" placeholder="예: 아홉 번째 황금빛 밤" /></div>
          <div class="field"><label>어워즈 공개 일시 (비밀 봉인 해제)</label><input class="input" name="revealAt" type="datetime-local" value="${nextYear}-12-27T19:00" /></div>
          <button type="submit" class="btn btn-gold btn-block">✨ 제${nextNum}회 시상식 오픈하기</button>
        </form>
      `;
      return;
    }

    if (ui.modal.type === 'category') {
      const cat = ui.modal.payload.categoryId
        ? state.categories.find((c) => c.id === ui.modal.payload.categoryId)
        : null;
      sheet.innerHTML = `
        <div class="modal-handle"></div>
        <div class="modal-header">
          <h3 class="modal-title">${cat ? '부문 수정' : '새 시상 부문 추가'}</h3>
          <button class="icon-close-btn" data-action="close-modal">✕</button>
        </div>
        <form id="category-modal-form" data-cat-id="${H.escapeHtml(cat?.id || '')}" style="display:flex;flex-direction:column;gap:12px;">
          <div style="display:grid;grid-template-columns:76px 1fr;gap:8px;">
            <div class="field"><label>아이콘</label><input class="input" name="icon" value="${H.escapeHtml(cat?.icon || '🏆')}" style="text-align:center;font-size:20px;" /></div>
            <div class="field"><label>부문 이름 *</label><input class="input" name="name" value="${H.escapeHtml(cat?.name || '')}" required /></div>
          </div>
          <div class="field"><label>설명</label><input class="input" name="description" value="${H.escapeHtml(cat?.description || '')}" /></div>
          <button type="submit" class="btn btn-gold btn-block">저장하기</button>
        </form>
      `;
    }
  }

  // ==================== COUNTDOWN TICKER ====================
  function syncCountdownTimer(state) {
    if (countdownInterval) {
      clearInterval(countdownInterval);
      countdownInterval = null;
    }
    const activeEd = getActiveEdition(state);
    if (ui.tab !== 'home' || !activeEd || Store.isEditionRevealed(activeEd) || !activeEd.revealAt) {
      return;
    }
    countdownInterval = setInterval(() => {
      const parts = H.getCountdownParts(activeEd.revealAt);
      if (!parts) return;
      if (parts.diff <= 0) {
        clearInterval(countdownInterval);
        countdownInterval = null;
        H.launchGoldConfetti();
        H.showToast('🎉 어워즈 시간이 되었습니다! 비밀 봉인이 해제됩니다!');
        render();
        return;
      }
      const grid = document.getElementById('live-countdown-grid');
      if (!grid) return;
      ['days', 'hours', 'mins', 'secs'].forEach((k) => {
        const el = grid.querySelector(`[data-cd="${k}"]`);
        if (el) el.textContent = parts[k];
      });
    }, 1000);
  }

  // ==================== MASTER RENDER ====================
  function render() {
    const state = Store.getState();
    const syncStatus = Store.getSyncStatus();
    if (!state) return;
    ensureSelections(state);

    // 시상식 기간이 아닐 때(현재 회차가 마감 상태)는 첫 화면을 아카이브 탭으로 기본 표시
    if (!ui.hasUserNavigated) {
      const activeEd = getActiveEdition(state);
      const isOffSeason = !activeEd || Store.isEditionLocked(activeEd);
      ui.tab = isOffSeason ? 'archive' : 'home';
    }

    if (!Store.isMember() && (ui.tab === 'submit' || ui.tab === 'manage')) {
      const activeEd = getActiveEdition(state);
      ui.tab = !activeEd || Store.isEditionLocked(activeEd) ? 'archive' : 'home';
    }

    document.getElementById('topbar').innerHTML = renderTopbar(state, syncStatus);
    document.getElementById('bottom-nav').innerHTML = renderBottomNav(state);

    const main = document.getElementById('main-content');
    let html = '';
    switch (ui.tab) {
      case 'home':
        html = renderHome(state);
        break;
      case 'submit':
        html = renderSubmitTab(state);
        break;
      case 'archive':
        html = renderArchiveTab(state);
        break;
      case 'manage':
        html = renderManageTab(state, syncStatus);
        break;
    }
    main.innerHTML = html;
    renderModal(state);
    syncCountdownTimer(state);
  }

  async function rebuildInstaPreview(editionId) {
    const state = Store.getState();
    const ed = state.editions.find((e) => e.id === editionId) || getActiveEdition(state);
    if (!ed) return;
    try {
      const cards = await H.generateInstagramCards({
        edition: ed,
        categories: state.categories,
        entries: state.entries,
        pageCount: ui.instaPageCount,
        theme: ui.instaTheme,
      });
      ui.instaCards = cards;
    } catch (err) {
      ui.instaCards = [];
      H.showToast('인스타 이미지 생성에 실패했습니다.', true);
    } finally {
      ui.instaLoading = false;
      render();
    }
  }

  // ==================== EVENTS ====================
  document.addEventListener('click', async (e) => {
    if (e.target.closest('a[data-stop-card="true"]')) return;
    if (e.target.id === 'modal-backdrop') {
      ui.modal = null;
      render();
      return;
    }

    const trigger = e.target.closest('[data-action]');
    if (!trigger) return;
    const action = trigger.dataset.action;
    const state = Store.getState();
    const activeEd = getActiveEdition(state);

    try {
      switch (action) {
        case 'nav':
          if (!Store.isMember() && (trigger.dataset.tab === 'submit' || trigger.dataset.tab === 'manage')) {
            ui.modal = { type: 'member-login', payload: {} };
            render();
            return;
          }
          ui.hasUserNavigated = true;
          ui.tab = trigger.dataset.tab;
          window.scrollTo({ top: 0, behavior: 'instant' });
          render();
          break;

        case 'open-member-modal':
          ui.modal = { type: 'member-login', payload: {} };
          render();
          break;

        case 'copy-invite-link': {
          const inviteUrl = `${window.location.origin}${window.location.pathname}?code=${encodeURIComponent(Store.getPasscode())}`;
          if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(inviteUrl);
            H.showToast('🔗 친구 전용 초대 링크를 복사했습니다!');
          } else {
            prompt('아래 친구 전용 초대 링크를 복사해 공유하세요:', inviteUrl);
          }
          break;
        }

        case 'logout-member':
          Store.lockMember();
          ui.tab = 'home';
          H.showToast('👀 외부 공개(보기 전용) 화면으로 전환했습니다.');
          render();
          break;

        case 'home-cat':
          ui.homeCategoryId = trigger.dataset.catId;
          render();
          break;

        case 'submit-for-category':
          ui.hasUserNavigated = true;
          ui.tab = 'submit';
          if (trigger.dataset.catId && trigger.dataset.catId !== 'all') {
            ui.submitCategoryId = trigger.dataset.catId;
          }
          window.scrollTo({ top: 0, behavior: 'instant' });
          render();
          break;

        case 'toggle-manual-reveal': {
          if (!activeEd || Store.isEditionLocked(activeEd)) return;
          const currentlyRevealed = Store.isEditionRevealed(activeEd);
          if (currentlyRevealed) {
            // 다시 봉인하려면 revealAt이 미래 시각이 되도록 유지/설정
            const nextRevealAt =
              activeEd.revealAt && new Date(activeEd.revealAt).getTime() > Date.now()
                ? activeEd.revealAt
                : window.GrannySeed.defaultRevealIso();
            await Store.saveEdition({ ...activeEd, manualReveal: false, revealAt: nextRevealAt });
            H.showToast('🔒 후보들을 다시 비밀 봉인했습니다.');
          } else {
            await Store.saveEdition({ ...activeEd, manualReveal: true });
            H.launchFireworks('best');
            H.showToast('🎆 봉인이 해제되었습니다! 올해의 모든 후보가 부문별로 공개됩니다!');
          }
          break;
        }

        case 'close-current-edition':
          if (!activeEd) return;
          if (confirm(`제${activeEd.number}회(${activeEd.year})를 마감할까요? 마감 후에는 아카이브(읽기 전용)로 잠깁니다.`)) {
            await Store.saveEdition({ ...activeEd, status: 'archived', manualReveal: true });
            ui.tab = 'archive';
            ui.archiveSubTab = 'edition';
            ui.archiveEditionId = activeEd.id;
            H.showToast(`📜 제${activeEd.number}회가 아카이브에 영구 기록되었습니다!`);
            render();
          }
          break;

        case 'reopen-current-edition':
          if (!activeEd) return;
          {
            const futureReveal =
              activeEd.revealAt && new Date(activeEd.revealAt).getTime() > Date.now()
                ? activeEd.revealAt
                : window.GrannySeed.defaultRevealIso();
            await Store.saveEdition({
              ...activeEd,
              status: 'open',
              manualReveal: false,
              revealAt: futureReveal,
            });
            H.showToast(`🔓 제${activeEd.number}회 후보 제출을 다시 열고 비밀 봉인했습니다!`);
            render();
          }
          break;

        case 'trigger-yt-search': {
          const titleEl = document.getElementById('sub-title');
          if (titleEl) ui.submitTitle = titleEl.value;
          await runYouTubeSearch(ui.submitTitle);
          break;
        }

        case 'pick-yt': {
          const ytId = trigger.dataset.ytId;
          const item = ui.ytResults.find((x) => x.id === ytId);
          if (!item) return;
          if (ui.submitSelectedYtId === item.id) {
            ui.submitSelectedYtId = '';
            ui.submitLinkUrl = '';
            ui.submitImageUrl = '';
            ui.submitYoutubeTitle = '';
          } else {
            ui.submitSelectedYtId = item.id;
            ui.submitLinkUrl = item.url;
            ui.submitImageUrl = item.thumbnail;
            ui.submitYoutubeTitle = item.title;
            if (!ui.submitSubtitle && item.channel) {
              ui.submitSubtitle = item.channel;
            }
          }
          updateYouTubePickerDOM();
          break;
        }

        case 'clear-yt-selection':
          ui.submitSelectedYtId = '';
          ui.submitLinkUrl = '';
          ui.submitImageUrl = '';
          ui.submitYoutubeTitle = '';
          ui.submitManualYtInput = '';
          updateYouTubePickerDOM();
          break;

        case 'apply-manual-yt': {
          const inputEl = document.getElementById('yt-manual-url-input');
          const rawUrl = (inputEl ? inputEl.value : ui.submitManualYtInput || '').trim();
          if (!rawUrl) {
            H.showToast('유튜브 링크를 먼저 붙여넣어 주세요.', true);
            return;
          }
          const vid = H.extractYouTubeId(rawUrl);
          if (!vid) {
            H.showToast('올바른 유튜브 영상 링크가 아닙니다. (youtube.com / youtu.be / shorts)', true);
            return;
          }
          ui.submitManualYtInput = rawUrl;
          ui.submitSelectedYtId = vid;
          ui.submitLinkUrl = `https://www.youtube.com/watch?v=${vid}`;
          ui.submitImageUrl = `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`;
          ui.submitYoutubeTitle = '직접 선택한 YouTube 영상';
          updateYouTubePickerDOM();
          H.showToast('▶ 유튜브 링크와 썸네일을 적용했습니다!');
          break;
        }

        case 'toggle-custom-media':
          ui.showCustomMedia = !ui.showCustomMedia;
          render();
          break;

        case 'archive-subtab':
          ui.archiveSubTab = trigger.dataset.sub;
          render();
          break;

        case 'archive-ed':
          ui.archiveEditionId = trigger.dataset.edId;
          ui.archiveAwardFilter = 'all';
          render();
          break;

        case 'archive-award-filter':
          ui.archiveAwardFilter = trigger.dataset.filter;
          render();
          break;

        case 'archive-cat-award-filter':
          ui.archiveCatAwardFilter = trigger.dataset.filter;
          render();
          break;

        case 'set-submit-award-type':
          ui.submitAwardType = trigger.dataset.type;
          render();
          break;

        case 'archive-cat':
          ui.archiveCategoryId = trigger.dataset.catId;
          render();
          break;

        case 'open-entry':
          ui.modal = { type: 'entry', payload: { entryId: trigger.dataset.entryId, editing: false } };
          render();
          break;

        case 'start-edit-entry':
          ui.modal = { type: 'entry', payload: { entryId: trigger.dataset.entryId, editing: true } };
          render();
          break;

        case 'cancel-edit-entry':
          ui.modal = { type: 'entry', payload: { entryId: trigger.dataset.entryId, editing: false } };
          render();
          break;

        case 'toggle-winner': {
          const targetEntry = state.entries.find((x) => x.id === trigger.dataset.entryId);
          const won = await Store.toggleWinner(trigger.dataset.entryId);
          if (won) {
            H.launchFireworks(targetEntry?.awardType === 'worst' ? 'worst' : 'best');
            H.showToast(
              targetEntry?.awardType === 'worst'
                ? '🎆💀 올해의 WORST로 최종 선정되었습니다!'
                : '🎆🏆 올해의 수상작으로 최종 선정되었습니다!'
            );
          } else {
            H.showToast('최종 선정을 해제했습니다.');
          }
          break;
        }

        case 'open-insta-modal': {
          const edId = trigger.dataset.edId || activeEd?.id;
          ui.modal = { type: 'insta-export', payload: { editionId: edId } };
          ui.instaLoading = true;
          ui.instaCards = [];
          render();
          await rebuildInstaPreview(edId);
          break;
        }

        case 'set-insta-pages': {
          ui.instaPageCount = Number(trigger.dataset.pages) === 1 ? 1 : 2;
          ui.instaLoading = true;
          render();
          await rebuildInstaPreview(ui.modal?.payload?.editionId || activeEd?.id);
          break;
        }

        case 'set-insta-theme': {
          ui.instaTheme = trigger.dataset.theme === 'ivory' ? 'ivory' : 'dark';
          ui.instaLoading = true;
          render();
          await rebuildInstaPreview(ui.modal?.payload?.editionId || activeEd?.id);
          break;
        }

        case 'download-insta-card': {
          const card = ui.instaCards[Number(trigger.dataset.idx)];
          if (!card) return;
          const a = document.createElement('a');
          a.href = card.dataUrl;
          a.download = card.filename;
          a.click();
          H.showToast(`📸 ${card.filename} 저장을 시작했습니다!`);
          break;
        }

        case 'download-all-insta': {
          ui.instaCards.forEach((card, i) => {
            setTimeout(() => {
              const a = document.createElement('a');
              a.href = card.dataUrl;
              a.download = card.filename;
              a.click();
            }, i * 350);
          });
          H.showToast('📸 인스타 요약 이미지 2장을 모두 저장합니다!');
          break;
        }

        case 'share-insta-card': {
          const card = ui.instaCards[Number(trigger.dataset.idx)];
          if (!card) return;
          const blob = await (await fetch(card.dataUrl)).blob();
          const file = new File([blob], card.filename, { type: 'image/png' });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({
              files: [file],
              title: 'Granny Awards 결과 요약',
            });
          } else {
            const a = document.createElement('a');
            a.href = card.dataUrl;
            a.download = card.filename;
            a.click();
          }
          break;
        }

        case 'delete-entry':
          if (confirm('이 후보를 삭제할까요?')) {
            await Store.deleteEntry(trigger.dataset.entryId);
            ui.modal = null;
            H.showToast('후보를 삭제했습니다.');
            render();
          }
          break;

        case 'open-new-edition-modal':
          ui.modal = { type: 'new-edition', payload: {} };
          render();
          break;

        case 'open-category-modal':
          ui.modal = { type: 'category', payload: { categoryId: null } };
          render();
          break;

        case 'edit-category':
          ui.modal = { type: 'category', payload: { categoryId: trigger.dataset.catId } };
          render();
          break;

        case 'delete-category':
          if (confirm('이 부문을 삭제할까요?')) {
            await Store.deleteCategory(trigger.dataset.catId);
            H.showToast('부문을 삭제했습니다.');
          }
          break;

        case 'disconnect-sb':
          Store.disconnectSupabase();
          H.showToast('로컬 모드로 전환했습니다.');
          break;

        case 'export-json': {
          const blob = new Blob([Store.exportJSON()], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `granny-awards-backup-${new Date().toISOString().slice(0, 10)}.json`;
          a.click();
          URL.revokeObjectURL(url);
          H.showToast('JSON 백업을 저장했습니다.');
          break;
        }

        case 'clear-current':
          if (confirm('올해 회차에 들어있는 샘플 후보만 비울까요? (1~7회 아카이브는 유지됩니다)')) {
            await Store.clearCurrentEditionEntries();
            H.showToast('올해 후보 목록을 깨끗하게 비웠습니다.');
          }
          break;

        case 'reset-samples':
          if (confirm('초기 샘플 데이터로 복원할까요?')) {
            await Store.resetToSampleData();
            H.showToast('샘플 데이터를 복원했습니다.');
          }
          break;

        case 'close-modal':
          ui.modal = null;
          render();
          break;
      }
    } catch (err) {
      H.showToast(err.message || '오류가 발생했습니다.', true);
    }
  });

  // Live Input Listeners (debounced YouTube search on title typing!)
  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.id === 'sub-title') {
      ui.submitTitle = t.value;
      if (ytDebounceTimer) clearTimeout(ytDebounceTimer);
      ytDebounceTimer = setTimeout(() => {
        runYouTubeSearch(ui.submitTitle);
      }, 450);
      return;
    }
    if (t.id === 'sub-by') ui.submitBy = t.value;
    if (t.id === 'sub-comment') ui.submitComment = t.value;
    if (t.id === 'sub-subtitle') ui.submitSubtitle = t.value;
    if (t.id === 'sub-link') ui.submitLinkUrl = t.value;
    if (t.id === 'yt-manual-url-input') {
      ui.submitManualYtInput = t.value;
      const vid = H.extractYouTubeId(t.value);
      if (vid && vid !== ui.submitSelectedYtId) {
        ui.submitSelectedYtId = vid;
        ui.submitLinkUrl = `https://www.youtube.com/watch?v=${vid}`;
        ui.submitImageUrl = `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`;
        ui.submitYoutubeTitle = '직접 선택한 YouTube 영상';
        const pos = t.selectionStart;
        updateYouTubePickerDOM();
        const nextEl = document.getElementById('yt-manual-url-input');
        if (nextEl) {
          nextEl.focus();
          nextEl.setSelectionRange(pos, pos);
        }
        H.showToast('▶ 유튜브 링크와 썸네일이 자동 적용되었습니다!');
      }
      return;
    }

    if (t.id === 'archive-search-input') {
      ui.archiveSearch = t.value;
      const pos = t.selectionStart;
      render();
      const el = document.getElementById('archive-search-input');
      if (el) {
        el.focus();
        el.setSelectionRange(pos, pos);
      }
    }
  });

  document.addEventListener('change', async (e) => {
    const t = e.target;
    if (t.id === 'sub-category') {
      ui.submitCategoryId = t.value;
      const cat = Store.getState().categories.find((c) => c.id === t.value);
      ui.submitAwardType = cat?.bestWorst ? 'best' : 'pick';
      render();
      return;
    }
    if (t.id === 'sub-image-file' && t.files?.[0]) {
      try {
        ui.submitImageUrl = await H.compressImageFile(t.files[0]);
        H.showToast('사진을 첨부했습니다!');
      } catch (err) {
        H.showToast(err.message, true);
      }
      return;
    }
    if (t.id === 'import-json-file' && t.files?.[0]) {
      try {
        await Store.importJSON(await t.files[0].text());
        H.showToast('JSON 데이터를 불러왔습니다!');
      } catch (err) {
        H.showToast(err.message || 'JSON 불러오기 실패', true);
      }
    }
  });

  document.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const state = Store.getState();
    const activeEd = getActiveEdition(state);

    try {
      if (form.id === 'submit-nominee-form') {
        const fd = new FormData(form);
        const title = (fd.get('title') || '').toString().trim();
        if (!title) return;
        const submittedBy = (fd.get('submittedBy') || '').toString().trim() || '익명';
        const categoryId = fd.get('categoryId').toString();
        const manualLink = (fd.get('linkUrl') || '').toString().trim();
        const manualSub = (fd.get('subtitle') || '').toString().trim();

        const selectedCat = state.categories.find((c) => c.id === categoryId);
        const awardType = selectedCat?.bestWorst
          ? ui.submitAwardType === 'worst'
            ? 'worst'
            : 'best'
          : 'pick';

        Store.saveProfile(submittedBy);
        await Store.saveEntry({
          editionId: activeEd.id,
          categoryId,
          title,
          subtitle: manualSub || ui.submitSubtitle || '',
          submittedBy,
          comment: (fd.get('comment') || '').toString().trim(),
          imageUrl: ui.submitImageUrl || '',
          linkUrl: manualLink || ui.submitLinkUrl || '',
          youtubeTitle: ui.submitYoutubeTitle || '',
          awardType,
          isWinner: false,
        });

        // Reset submit draft
        ui.submitTitle = '';
        ui.submitSubtitle = '';
        ui.submitComment = '';
        ui.submitLinkUrl = '';
        ui.submitImageUrl = '';
        ui.submitYoutubeTitle = '';
        ui.submitSelectedYtId = '';
        ui.submitManualYtInput = '';
        ui.ytResults = [];
        ui.ytQueryUsed = '';
        ui.showCustomMedia = false;

        ui.tab = 'home';
        ui.homeCategoryId = categoryId;
        window.scrollTo({ top: 0, behavior: 'smooth' });
        H.showToast(
          Store.isEditionRevealed(activeEd)
            ? `✨ "${title}" 후보가 게시되었습니다!`
            : `🔒 "${title}" 비밀 봉투에 안전하게 접수되었습니다!`
        );
        render();
        return;
      }

      if (form.id === 'member-login-form') {
        const code = (new FormData(form).get('passcode') || '').toString().trim();
        if (Store.tryUnlockMember(code)) {
          ui.modal = null;
          H.showToast('✨ 멤버로 입장했습니다! 후보 제출과 관리가 열렸어요.');
          render();
        } else {
          H.showToast('암호가 일치하지 않습니다.', true);
        }
        return;
      }

      if (form.id === 'edit-entry-form') {
        const fd = new FormData(form);
        const entryId = form.dataset.entryId;
        const existing = state.entries.find((x) => x.id === entryId);
        if (!existing) return;
        const title = (fd.get('title') || '').toString().trim();
        if (!title) return;
        const nextLink = (fd.get('linkUrl') || '').toString().trim();
        let nextImage = (fd.get('imageUrl') || '').toString().trim();
        const nextYtId = H.extractYouTubeId(nextLink);
        const linkChanged = nextLink !== (existing.linkUrl || '');
        const imageUnchanged = nextImage === (existing.imageUrl || '');
        if (nextYtId && (!nextImage || (linkChanged && imageUnchanged))) {
          nextImage = `https://i.ytimg.com/vi/${nextYtId}/hqdefault.jpg`;
        }
        const nextCategoryId = fd.get('categoryId') ? fd.get('categoryId').toString() : existing.categoryId;
        const nextAwardType = fd.get('awardType') ? fd.get('awardType').toString() : existing.awardType;
        await Store.saveEntry({
          ...existing,
          categoryId: nextCategoryId,
          awardType: nextAwardType,
          title,
          subtitle: (fd.get('subtitle') || '').toString().trim(),
          comment: (fd.get('comment') || '').toString().trim(),
          linkUrl: nextLink,
          imageUrl: nextImage,
        });
        ui.modal = { type: 'entry', payload: { entryId, editing: false } };
        H.showToast('✨ 기록을 수정했습니다!');
        render();
        return;
      }

      if (form.id === 'reveal-settings-form' && activeEd) {
        const fd = new FormData(form);
        const revealAt = (fd.get('revealAt') || '').toString();
        const isFuture = revealAt && new Date(revealAt).getTime() > Date.now();
        await Store.saveEdition({
          ...activeEd,
          revealAt,
          eventDate: (fd.get('eventDate') || '').toString().trim(),
          location: (fd.get('location') || '').toString().trim(),
          manualReveal: isFuture ? false : activeEd.manualReveal,
        });
        H.showToast('어워즈 공개 일시와 정보를 저장했습니다!');
        return;
      }

      if (form.id === 'new-edition-form') {
        const fd = new FormData(form);
        // 기존 활성 회차는 자동 마감
        if (activeEd && !Store.isEditionLocked(activeEd)) {
          await Store.saveEdition({ ...activeEd, status: 'archived', manualReveal: true });
        }
        const created = await Store.saveEdition({
          number: Number(fd.get('number')),
          year: Number(fd.get('year')),
          title: (fd.get('title') || '').toString().trim(),
          tagline: (fd.get('tagline') || '').toString().trim(),
          eventDate: `${fd.get('year')}.12.27`,
          location: '',
          revealAt: (fd.get('revealAt') || '').toString(),
          manualReveal: false,
          status: 'open',
        });
        await Store.updateSettings({ activeEditionId: created.id });
        ui.modal = null;
        ui.tab = 'home';
        H.showToast(`🎉 ${created.title} 시즌이 오픈되었습니다!`);
        render();
        return;
      }

      if (form.id === 'category-modal-form') {
        const fd = new FormData(form);
        await Store.saveCategory({
          id: form.dataset.catId || undefined,
          icon: (fd.get('icon') || '🏆').toString().trim() || '🏆',
          name: (fd.get('name') || '').toString().trim(),
          description: (fd.get('description') || '').toString().trim(),
        });
        ui.modal = null;
        H.showToast('부문을 저장했습니다.');
        render();
        return;
      }

      if (form.id === 'supabase-connect-form') {
        const fd = new FormData(form);
        const url = (fd.get('sbUrl') || '').toString().trim();
        const key = (fd.get('sbKey') || '').toString().trim();
        if (!url || !key) {
          H.showToast('Supabase URL과 Key를 모두 입력해주세요.', true);
          return;
        }
        H.showToast('Supabase 연결 중...');
        await Store.connectSupabase(url, key);
        H.showToast('🎉 실시간 동기화가 연결되었습니다!');
      }
    } catch (err) {
      H.showToast(err.message || '처리에 실패했습니다.', true);
    }
  });

  Store.subscribe(() => render());
  Store.init();
})();
