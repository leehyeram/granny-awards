/**
 * Granny Awards 실제 1~7회 아카이브 데이터 (2019–2025) + 제8회 (2026) 올해 시상식
 * - 공식 작품명 및 표준 맞춤법 교정 완료
 * - 썸네일: 공식 포스터·앨범 커버·대표 인물 사진
 * - 링크: 검증된 공식 YouTube 뮤비·예고편·원본 영상
 */
window.GrannySeed = (function () {
  const DEFAULT_CATEGORIES = [
    { id: 'cat-song', name: '올해의 노래', icon: '🎵', description: '올해의 Best / Worst 노래', bestWorst: true, sortOrder: 1 },
    { id: 'cat-album', name: '올해의 앨범', icon: '💿', description: '올해의 Best / Worst 앨범', bestWorst: true, sortOrder: 2 },
    { id: 'cat-series', name: '올해의 시리즈', icon: '📺', description: '올해의 Best / Worst 드라마·시리즈·쇼', bestWorst: true, sortOrder: 3 },
    { id: 'cat-film', name: '올해의 영화', icon: '🎬', description: '올해의 Best / Worst 영화', bestWorst: true, sortOrder: 4 },
    { id: 'cat-youtube', name: '올해의 유튜브 콘텐츠', icon: '▶️', description: '올해의 Best / Worst 유튜브·영상', bestWorst: true, sortOrder: 5 },
    { id: 'cat-meme', name: '올해의 밈', icon: '✨', description: '올해를 휩쓴 최고의 밈과 유행어', bestWorst: false, sortOrder: 6 },
    { id: 'cat-discovery', name: '올해의 발견', icon: '🔭', description: '올해 새롭게 발견한 보석 같은 인물·작품', bestWorst: false, sortOrder: 7 },
    { id: 'cat-guilty', name: '올해의 길티 플레저', icon: '😈', description: '민망하지만 멈출 수 없었던 중독 콘텐츠', bestWorst: false, sortOrder: 8 },
    { id: 'cat-scandal', name: '올해의 병크', icon: '💥', description: '올해 우리를 충격에 빠뜨린 사건·이슈', bestWorst: false, sortOrder: 9 },
    { id: 'cat-person', name: '올해의 인물', icon: '👑', description: '올해의 Best / Worst 인물', bestWorst: true, sortOrder: 10 },
  ];

  function defaultRevealIso() {
    const d = new Date();
    d.setHours(19, 0, 0, 0);
    if (d.getTime() <= Date.now()) {
      d.setDate(d.getDate() + 1);
    }
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function ytLink(id, ytTitle) {
    return {
      linkUrl: `https://www.youtube.com/watch?v=${id}`,
      youtubeTitle: ytTitle || 'YouTube에서 보기',
    };
  }

  function ytFull(id, ytTitle) {
    return {
      imageUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      linkUrl: `https://www.youtube.com/watch?v=${id}`,
      youtubeTitle: ytTitle || 'YouTube에서 보기',
    };
  }

  function makeArchiveEntry(id, editionId, categoryId, awardType, title, extra = {}) {
    return {
      id,
      editionId,
      categoryId,
      awardType, // 'best' | 'worst' | 'pick'
      customCategory: extra.customCategory || '',
      title,
      subtitle: extra.subtitle || '',
      submittedBy: '',
      comment: extra.comment || '',
      imageUrl: extra.imageUrl || '',
      linkUrl: extra.linkUrl || '',
      youtubeTitle: extra.youtubeTitle || '',
      isWinner: awardType !== 'worst',
      createdAt: extra.createdAt || '2025-12-31T00:00:00Z',
    };
  }

  function createDefaultEditions() {
    return [
      {
        id: 'ed-8',
        number: 8,
        year: 2026,
        title: '제8회 Granny Awards',
        tagline: '여덟 번째 황금빛 밤, 올해 우리를 사로잡은 모든 콘텐츠',
        eventDate: '2026.12.27',
        location: '',
        revealAt: defaultRevealIso(),
        manualReveal: false,
        status: 'open',
      },
      { id: 'ed-7', number: 7, year: 2025, title: '2025 7th GRANNY AWARDS', tagline: '일곱 번째 그래니 어워즈', eventDate: '2025', location: '', revealAt: '', manualReveal: true, status: 'archived' },
      { id: 'ed-6', number: 6, year: 2024, title: '2024 6th GRANNY AWARDS', tagline: '여섯 번째 그래니 어워즈', eventDate: '2024', location: '', revealAt: '', manualReveal: true, status: 'archived' },
      { id: 'ed-5', number: 5, year: 2023, title: '2023 5th GRANNY AWARDS', tagline: '다섯 번째 그래니 어워즈', eventDate: '2023', location: '', revealAt: '', manualReveal: true, status: 'archived' },
      { id: 'ed-4', number: 4, year: 2022, title: '2022 4th GRANNY AWARDS', tagline: '네 번째 그래니 어워즈', eventDate: '2022', location: '', revealAt: '', manualReveal: true, status: 'archived' },
      { id: 'ed-3', number: 3, year: 2021, title: '2021 3rd GRANNY AWARDS', tagline: '세 번째 그래니 어워즈', eventDate: '2021', location: '', revealAt: '', manualReveal: true, status: 'archived' },
      { id: 'ed-2', number: 2, year: 2020, title: '2020 2nd GRANNY AWARDS', tagline: '두 번째 그래니 어워즈', eventDate: '2020', location: '', revealAt: '', manualReveal: true, status: 'archived' },
      { id: 'ed-1', number: 1, year: 2019, title: '2019 1st GRANNY AWARDS', tagline: '전설의 시작, 제1회 그래니 어워즈', eventDate: '2019', location: '', revealAt: '', manualReveal: true, status: 'archived' },
    ];
  }

  const DEFAULT_ENTRIES = [
    // =========================================================================
    // 7회 (2025) — 2025 7th GRANNY AWARDS
    // =========================================================================
    makeArchiveEntry('a7-1', 'ed-7', 'cat-song', 'best', 'Saja Boys - Soda Pop (소다팝)', {
      subtitle: 'KPop Demon Hunters OST',
      imageUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/e1/15/42/e1154273-8ecd-5702-e6e6-597f28001681/25UMGIM82363.rgb.jpg/600x600bb.jpg',
      ...ytLink('983bBbJx0Mk', '"Soda Pop" Official Lyric Video'),
    }),
    makeArchiveEntry('a7-2', 'ed-7', 'cat-song', 'worst', 'aespa - Rich Man', {
      subtitle: '에스파',
      imageUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Video211/v4/da/00/ab/da00ab13-ddc0-fc58-15e0-167dd3a7734a/KRZ262500288.jpg/600x600bb.jpg',
      ...ytLink('5oQVTnq-UKk', "aespa 에스파 'Rich Man' MV"),
    }),
    makeArchiveEntry('a7-3', 'ed-7', 'cat-album', 'best', '제니 (JENNIE) - Ruby', {
      subtitle: '정규 1집',
      imageUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/97/4d/0e/974d0ed9-0c7b-59da-da0f-7a22ebfc1479/196872953367.jpg/600x600bb.jpg',
      ...ytLink('XD00TJ-6WSw', 'JENNIE - like JENNIE (Official Live)'),
    }),
    makeArchiveEntry('a7-4', 'ed-7', 'cat-series', 'best', '모태솔로지만 연애는 하고 싶어', {
      subtitle: 'Netflix 연애 리얼리티',
      imageUrl: 'https://static.tvmaze.com/uploads/images/medium_portrait/577/1443730.jpg',
      ...ytLink('1twMhC8-nFA', '모태솔로지만 연애는 하고 싶어 | 공식 예고편'),
    }),
    makeArchiveEntry('a7-5', 'ed-7', 'cat-series', 'worst', '오징어 게임 시즌 3', {
      subtitle: 'Netflix 시리즈',
      imageUrl: 'https://static.tvmaze.com/uploads/images/medium_portrait/576/1440521.jpg',
      ...ytLink('Y9E0S0r_Elg', '오징어 게임 시즌 3 | 공식 메인 예고편'),
    }),
    makeArchiveEntry('a7-6', 'ed-7', 'cat-film', 'best', '국보', {
      subtitle: 'Kokuho (2025)',
      imageUrl: 'https://upload.wikimedia.org/wikipedia/en/2/2e/Kokuho_poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      ...ytLink('zPhZYlxhI6c', '[국보] 메인 예고편'),
    }),
    makeArchiveEntry('a7-7', 'ed-7', 'cat-film', 'worst', '투게더 (Together)', {
      subtitle: 'Together (2025)',
      imageUrl: 'https://upload.wikimedia.org/wikipedia/en/e/e0/Together_film_poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      ...ytLink('aSR8mOPBa0I', 'Together - Official Trailer (2025)'),
    }),
    makeArchiveEntry('a7-8', 'ed-7', 'cat-youtube', 'best', '켄드릭 라마 슈퍼볼 하프타임 쇼', {
      subtitle: "Kendrick Lamar's Super Bowl LIX Halftime Show",
      imageUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/18/KendrickSZASPurs230725-144_%28cropped%29_desaturated.jpg/330px-KendrickSZASPurs230725-144_%28cropped%29_desaturated.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
      ...ytLink('KDorKy-13ak', "Kendrick Lamar's Apple Music Super Bowl Halftime Show | NFL"),
    }),
    makeArchiveEntry('a7-9', 'ed-7', 'cat-meme', 'pick', '폭유제이미'),
    makeArchiveEntry('a7-10', 'ed-7', 'cat-discovery', 'pick', '코르티스 안건호'),
    makeArchiveEntry('a7-11', 'ed-7', 'cat-guilty', 'pick', '민수롭다'),
    makeArchiveEntry('a7-12', 'ed-7', 'cat-scandal', 'worst', '카카오톡 업데이트'),
    makeArchiveEntry('a7-13', 'ed-7', 'cat-person', 'best', '카니'),
    makeArchiveEntry('a7-14', 'ed-7', 'cat-person', 'worst', '티모시 샬라메', {
      imageUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5c/Timoth%C3%A9e_Chalamet-63482_%28cropped%29.jpg/330px-Timoth%C3%A9e_Chalamet-63482_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
    }),

    // =========================================================================
    // 6회 (2024) — 2024 6th GRANNY AWARDS
    // =========================================================================
    makeArchiveEntry('a6-1', 'ed-6', 'cat-song', 'best', 'Lady Gaga & Bruno Mars - Die With A Smile', {
      subtitle: '레이디 가가 · 브루노 마스',
      imageUrl: 'https://upload.wikimedia.org/wikipedia/en/1/12/Lady_Gaga_and_Bruno_Mars_-_Die_with_a_Smile.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      ...ytLink('kPa7bsKwL-c', 'Lady Gaga, Bruno Mars - Die With A Smile (Official MV)'),
    }),
    makeArchiveEntry('a6-2', 'ed-6', 'cat-song', 'worst', 'IVE & David Guetta - Supernova Love', {
      subtitle: '아이브 · 데이비드 게타',
      imageUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/e9/f4/e6/e9f4e659-5321-9c7e-cd60-02067199d4d9/24UM1IM21583.rgb.jpg/600x600bb.jpg',
      ...ytLink('fyk6vjwI3wc', 'IVE, David Guetta - Supernova Love Official MV'),
    }),
    makeArchiveEntry('a6-3', 'ed-6', 'cat-album', 'best', 'Ariana Grande - eternal sunshine', {
      subtitle: '아리아나 그란데 정규 7집',
      imageUrl: 'https://upload.wikimedia.org/wikipedia/en/7/7e/Ariana_Grande_-_Eternal_Sunshine.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      ...ytLink('KNtJGQkC-WI', "Ariana Grande - we can't be friends (Official MV)"),
    }),
    makeArchiveEntry('a6-4', 'ed-6', 'cat-series', 'best', '흑백요리사: 요리 계급 전쟁', {
      subtitle: 'Netflix 오리지널 예능',
      imageUrl: 'https://static.tvmaze.com/uploads/images/medium_portrait/604/1510951.jpg',
      ...ytLink('vebF7wUQLMo', '흑백요리사: 요리 계급 전쟁 | 공식 예고편'),
    }),
    makeArchiveEntry('a6-5', 'ed-6', 'cat-series', 'worst', '더 에이트 쇼 (The 8 Show)', {
      subtitle: 'Netflix 시리즈',
      imageUrl: 'https://static.tvmaze.com/uploads/images/medium_portrait/519/1299086.jpg',
      ...ytLink('CWfWMxDqbN0', 'The 8 Show (더 에이트 쇼) | 공식 예고편 | 넷플릭스'),
    }),
    makeArchiveEntry('a6-6', 'ed-6', 'cat-film', 'best', '서브스턴스 (The Substance)', {
      subtitle: '코랄리 파르자 · 데미 무어',
      imageUrl: 'https://upload.wikimedia.org/wikipedia/en/f/ff/The_Substance_poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      ...ytLink('SVuNBndq0uM', '[서브스턴스] 메인 예고편'),
    }),
    makeArchiveEntry('a6-7', 'ed-6', 'cat-film', 'worst', '마담 웹 (Madame Web)', {
      subtitle: 'S. J. 클라크슨',
      imageUrl: 'https://upload.wikimedia.org/wikipedia/en/f/f0/Madame_Web_%28film%29_poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      ...ytLink('uoN1xfl5VZE', '[마담 웹] 메인 예고편'),
    }),
    makeArchiveEntry('a6-8', 'ed-6', 'cat-youtube', 'best', '미미미누 - 〈Super Lady〉 가창 인트로', {
      subtitle: '미미미누',
      ...ytFull('fv2t-JeRPv0', '미미미누 Super Lady'),
    }),
    makeArchiveEntry('a6-9', 'ed-6', 'cat-youtube', 'worst', '더보이즈 선우 - 〈누난 너무 예뻐〉', {
      subtitle: 'THE BOYZ MY ARTi FILM',
      ...ytFull('XZ_cGQU7x4M', "THE BOYZ 선우 | MY ARTi FILM '누난 너무 예뻐'"),
    }),
    makeArchiveEntry('a6-10', 'ed-6', 'cat-meme', 'pick', '남사할 (민수오빠)'),
    makeArchiveEntry('a6-11', 'ed-6', 'cat-discovery', 'pick', '뉴진스 하니 - 〈푸른 산호초〉', {
      subtitle: 'Bunnies Camp 2024 Tokyo Dome',
      imageUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/75/Hanni_241022.png/330px-Hanni_241022.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
      ...ytLink('KZS03wBvygg', "도쿄돔 뉴진스 하니 '푸른 산호초' 무대"),
    }),
    makeArchiveEntry('a6-12', 'ed-6', 'cat-guilty', 'pick', '갤럭시 키즈 (GALAXYKIDS)', {
      subtitle: 'Fly High',
      ...ytFull('dkgIa7aZjRY', 'GALAXYKIDS, Fly High [THE SHOW]'),
    }),
    makeArchiveEntry('a6-13', 'ed-6', 'cat-scandal', 'worst', '트리플스타'),
    makeArchiveEntry('a6-14', 'ed-6', 'cat-person', 'best', '민희진', {
      imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/9/9e/Min_Hee-jin_in_May_2024_1.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
    }),
    makeArchiveEntry('a6-15', 'ed-6', 'cat-person', 'worst', '태일'),

    // =========================================================================
    // 5회 (2023) — 2023 5th GRANNY AWARDS
    // =========================================================================
    makeArchiveEntry('a5-1', 'ed-5', 'cat-song', 'best', 'RIIZE - Get A Guitar', {
      subtitle: '라이즈',
      imageUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Video116/v4/d0/dd/c8/d0ddc810-d8d9-5586-a5ee-fca8d0cc77b7/KRZ262300296.jpg/600x600bb.jpg',
      ...ytLink('iUw3LPM7OBU', "RIIZE 라이즈 'Get A Guitar' MV"),
    }),
    makeArchiveEntry('a5-2', 'ed-5', 'cat-song', 'worst', '임영웅 - Do or Die', {
      subtitle: '임영웅',
      ...ytLink('tJut2wIsC1w', "임영웅 'Do or Die' Official M/V"),
    }),
    makeArchiveEntry('a5-3', 'ed-5', 'cat-album', 'best', '정국 (Jung Kook) - GOLDEN', {
      subtitle: '솔로 정규 1집',
      imageUrl: 'https://upload.wikimedia.org/wikipedia/en/d/d9/Jungkook_-_Golden.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      ...ytLink('UNo0TG9LwwI', "정국 'Standing Next to You' Official MV"),
    }),
    makeArchiveEntry('a5-4', 'ed-5', 'cat-album', 'worst', '뷔 (V) - Layover', {
      subtitle: '솔로 앨범',
      imageUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/93/51/e0/9351e0b4-a565-4232-d797-f60ca3aba82f/196922580031_Cover.jpg/600x600bb.jpg',
      ...ytLink('eI0iTRS0Ha8', "V 'Slow Dancing' Official MV"),
    }),
    makeArchiveEntry('a5-5', 'ed-5', 'cat-series', 'best', '진격의 거인 파이널 시즌 완결편', {
      subtitle: 'Attack on Titan Final Season',
      imageUrl: 'https://static.tvmaze.com/uploads/images/medium_portrait/632/1582290.jpg',
      ...ytLink('2ldnl_bQrEE', '[진격의 거인: 파이널 시즌] 완결편 예고편'),
    }),
    makeArchiveEntry('a5-6', 'ed-5', 'cat-series', 'worst', '청담국제고등학교', {
      subtitle: 'Wavve · Netflix 드라마',
      imageUrl: 'https://static.tvmaze.com/uploads/images/medium_portrait/577/1442673.jpg',
      ...ytLink('06bZn9SLw_s', '[청담국제고등학교] 티저 예고편'),
    }),
    makeArchiveEntry('a5-7', 'ed-5', 'cat-film', 'best', '바빌론 (Babylon)', {
      subtitle: '데이미언 셔젤',
      imageUrl: 'https://upload.wikimedia.org/wikipedia/en/d/db/Babylon_2022_poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      ...ytLink('kYkNIkymny8', '[바빌론] 메인 예고편'),
    }),
    makeArchiveEntry('a5-8', 'ed-5', 'cat-film', 'worst', '길복순', {
      subtitle: 'Netflix 영화',
      imageUrl: 'https://upload.wikimedia.org/wikipedia/en/c/c0/Kill_Boksoon.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      ...ytLink('J6dwYut1D4s', '길복순 | 파이널 예고편 | 넷플릭스'),
    }),
    makeArchiveEntry('a5-9', 'ed-5', 'cat-youtube', 'best', '승헌쓰 - 원밀리언 메가크루'),
    makeArchiveEntry('a5-10', 'ed-5', 'cat-youtube', 'worst', '경영자들'),
    makeArchiveEntry('a5-11', 'ed-5', 'cat-meme', 'pick', '【최애의 아이】', {
      subtitle: 'YOASOBI - 〈아이돌〉 챌린지',
      imageUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/dc/2d/40/dc2d407b-2ca0-d41e-6ccb-0fd625abf8f0/197188911638.jpg/600x600bb.jpg',
      ...ytLink('ZRtdQ81jPUQ', 'YOASOBI「アイドル」 Official Music Video'),
    }),
    makeArchiveEntry('a5-12', 'ed-5', 'cat-discovery', 'pick', '원빈 · 나띠'),
    makeArchiveEntry('a5-13', 'ed-5', 'cat-guilty', 'pick', '닛몰캐시'),
    makeArchiveEntry('a5-14', 'ed-5', 'cat-scandal', 'worst', '개그콘서트 방송 재개'),
    makeArchiveEntry('a5-15', 'ed-5', 'cat-person', 'best', '푸바오', {
      imageUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c9/Fu_bao_20240115.jpg/330px-Fu_bao_20240115.jpg?utm_source=ko.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
    }),
    makeArchiveEntry('a5-16', 'ed-5', 'cat-person', 'worst', '주 모 작가 내외'),

    // =========================================================================
    // 4회 (2022) — 2022 4th GRANNY AWARDS
    // =========================================================================
    makeArchiveEntry('a4-1', 'ed-4', 'cat-song', 'best', 'NewJeans - Hype Boy', {
      subtitle: '뉴진스',
      imageUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Video122/v4/7c/45/ae/7c45ae73-fc3f-e363-f968-fdb9fdbdecf9/Job02117f4b-6b12-4be0-bbfe-ab30e12adbab-134427007-PreviewImage_preview_image_146266_video_sdr-Time1658803736170.png/600x600bb.jpg',
      ...ytLink('9wUKhEgnllc', "NewJeans 'Hype Boy' Official MV"),
    }),
    makeArchiveEntry('a4-2', 'ed-4', 'cat-song', 'worst', '비 (RAIN) - DOMESTIC (팔각정)', {
      subtitle: '비 X SMF',
      ...ytLink('3P8GqaecZJg', '비(RAIN) X SMF - DOMESTIC (팔각정) MV'),
    }),
    makeArchiveEntry('a4-3', 'ed-4', 'cat-album', 'best', "Harry Styles - Harry's House", {
      subtitle: '공동 Best 앨범',
      imageUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/2a/19/fb/2a19fb85-2f70-9e44-f2a9-82abe679b88e/886449990061.jpg/600x600bb.jpg',
      ...ytLink('H5v3kku4y6Q', 'Harry Styles - As It Was (Official Video)'),
    }),
    makeArchiveEntry('a4-4', 'ed-4', 'cat-album', 'best', "Sabrina Carpenter - emails i can't send", {
      subtitle: '공동 Best 앨범',
      imageUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/73/ae/bc/73aebca9-6c0c-4392-e083-71913b6b590d/23UMGIM16393.rgb.jpg/600x600bb.jpg',
      ...ytLink('YcSP1ZUf1eQ', 'Sabrina Carpenter - Nonsense (Official Video)'),
    }),
    makeArchiveEntry('a4-5', 'ed-4', 'cat-album', 'worst', '싸이 (PSY) - 싸다9', {
      subtitle: '정규 9집',
      imageUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Video112/v4/d9/06/a9/d906a94b-c173-f92b-4b7c-7276558221ea/8809856807786.jpg/600x600bb.jpg',
      ...ytLink('8dJyRm2jJ-U', "PSY - 'That That' MV"),
    }),
    makeArchiveEntry('a4-6', 'ed-4', 'cat-series', 'best', '러브, 데스 + 로봇 시즌 3 〈히바로〉', {
      subtitle: 'Love, Death + Robots Vol. 3 · Jibaro',
      imageUrl: 'https://static.tvmaze.com/uploads/images/medium_portrait/501/1253559.jpg',
      ...ytLink('U3KwgUcmwlg', 'LOVE, DEATH + ROBOTS Vol. 3: Jibaro'),
    }),
    makeArchiveEntry('a4-7', 'ed-4', 'cat-series', 'worst', '종이의 집: 공동경제구역', {
      subtitle: 'Netflix 시리즈',
      imageUrl: 'https://static.tvmaze.com/uploads/images/medium_portrait/430/1076004.jpg',
      ...ytLink('53T3RIohIi0', '종이의 집: 공동경제구역 | 공식 예고편'),
    }),
    makeArchiveEntry('a4-8', 'ed-4', 'cat-film', 'best', '헤어질 결심', {
      subtitle: '박찬욱',
      imageUrl: 'https://upload.wikimedia.org/wikipedia/en/8/82/Decision_to_Leave_film_poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      ...ytLink('A33AdB4u8GQ', '[헤어질 결심] 2차 예고편'),
    }),
    makeArchiveEntry('a4-9', 'ed-4', 'cat-film', 'worst', '비상선언', {
      subtitle: '한재림',
      ...ytLink('oGZRqMR_KOw', '[비상선언] 공식 예고편'),
    }),
    makeArchiveEntry('a4-10', 'ed-4', 'cat-youtube', 'best', '다나카', {
      subtitle: '나몰라패밀리 핫쇼',
      ...ytFull('qs9vI-kc2Mk', 'TANAKA - 와스레나이 Official MV'),
    }),
    makeArchiveEntry('a4-11', 'ed-4', 'cat-youtube', 'worst', 'Sam Smith - GIMME (Teaser)', {
      subtitle: 'YouTube Shorts',
      imageUrl: 'https://i.ytimg.com/vi/68SBexgnmMU/hqdefault.jpg',
      linkUrl: 'https://youtube.com/shorts/68SBexgnmMU?feature=share',
      youtubeTitle: 'Sam Smith - GIMME (Teaser Shorts)',
    }),
    makeArchiveEntry('a4-12', 'ed-4', 'cat-meme', 'pick', '말년 병장의 영혼이 들어간 아내', {
      subtitle: '레전드 빙의 밈',
      ...ytFull('G-coRCjYF4I', '군인에게 빙의된 아내 | #엑소시스트'),
    }),
    makeArchiveEntry('a4-13', 'ed-4', 'cat-discovery', 'pick', '조규성 · 정성일 · 숏박스 조진세', {
      imageUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a7/191130_%EB%B6%80%EC%82%B0%EC%95%84%EC%9D%B4%ED%8C%8C%ED%81%AC_VS_FC%EC%95%88%EC%96%91_%ED%94%8C%EB%A0%88%EC%9D%B4%EC%98%A4%ED%94%84%2C_%EC%A1%B0%EA%B7%9C%EC%84%B1_2.jpg/330px-191130_%EB%B6%80%EC%82%B0%EC%95%84%EC%9D%B4%ED%8C%8C%ED%81%AC_VS_FC%EC%95%88%EC%96%91_%ED%94%8C%EB%A0%88%EC%9D%B4%EC%98%A4%ED%94%84%2C_%EC%A1%B0%EA%B7%9C%EC%84%B1_2.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
    }),
    makeArchiveEntry('a4-14', 'ed-4', 'cat-guilty', 'pick', 'Sam Smith & Kim Petras - Unholy', {
      subtitle: '샘 스미스 · 킴 페트라스',
      imageUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/a4/0c/bd/a40cbd9d-bb38-8164-cd30-e107c8c7bb0e/22UMGIM83430.rgb.jpg/600x600bb.jpg',
      ...ytLink('Uq9gPaIzbe8', 'Sam Smith, Kim Petras - Unholy (Official MV)'),
    }),
    makeArchiveEntry('a4-15', 'ed-4', 'cat-scandal', 'worst', '난리 난 스미스 가문', {
      subtitle: '윌 스미스 아카데미 시상식 사건 · 샘 스미스 SNS 활동',
      imageUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/55/TechCrunch_Disrupt_San_Francisco_2019_-_Day_1_%2848834070763%29_%28cropped%29.jpg/330px-TechCrunch_Disrupt_San_Francisco_2019_-_Day_1_%2848834070763%29_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
    }),
    makeArchiveEntry('a4-16', 'ed-4', 'cat-person', 'best', '뉴진스 하니', {
      imageUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/75/Hanni_241022.png/330px-Hanni_241022.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
    }),
    makeArchiveEntry('a4-17', 'ed-4', 'cat-person', 'worst', '에즈라 밀러 · 강다니엘', {
      imageUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ec/Ezra_Miller_by_Gage_Skidmore_2.jpg/330px-Ezra_Miller_by_Gage_Skidmore_2.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
    }),

    // =========================================================================
    // 3회 (2021) — 2021 3rd GRANNY AWARDS
    // =========================================================================
    makeArchiveEntry('a3-1', 'ed-3', 'cat-song', 'best', 'STAYC - ASAP', {
      subtitle: '스테이씨',
      imageUrl: 'https://upload.wikimedia.org/wikipedia/en/4/49/STAYC_-_Staydom.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      ...ytLink('NsY-9MCOIAQ', "STAYC(스테이씨) 'ASAP' MV"),
    }),
    makeArchiveEntry('a3-2', 'ed-3', 'cat-song', 'worst', '임영웅 - 사랑은 늘 도망가', {
      subtitle: '신사와 아가씨 OST',
      ...ytLink('pVC1DU_IPlQ', '임영웅 - 사랑은 늘 도망가'),
    }),
    makeArchiveEntry('a3-3', 'ed-3', 'cat-album', 'best', 'Justin Bieber - Justice', {
      subtitle: '정규 6집',
      imageUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/e0/92/da/e092da2d-9f6d-11dc-7843-2021e95a2b61/21UMGIM17518.rgb.jpg/600x600bb.jpg',
    }),
    makeArchiveEntry('a3-4', 'ed-3', 'cat-album', 'worst', 'Adele - 30', {
      subtitle: '정규 4집',
      imageUrl: 'https://upload.wikimedia.org/wikipedia/en/7/76/Adele_-_30.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      ...ytLink('U3ASj1L6_sY', 'Adele - Easy On Me (Official Video)'),
    }),
    makeArchiveEntry('a3-5', 'ed-3', 'cat-series', 'best', '아케인 (Arcane)', {
      subtitle: 'Netflix 애니메이션 시리즈',
      imageUrl: 'https://static.tvmaze.com/uploads/images/medium_portrait/536/1340287.jpg',
      ...ytLink('fXmAurh012s', 'Arcane | Official Trailer | Netflix'),
    }),
    makeArchiveEntry('a3-6', 'ed-3', 'cat-series', 'worst', '고요의 바다', {
      subtitle: 'Netflix 시리즈',
      imageUrl: 'https://static.tvmaze.com/uploads/images/medium_portrait/378/946511.jpg',
      ...ytLink('6rn-TRf1p6s', '고요의 바다 | 공식 예고편 | 넷플릭스'),
    }),
    makeArchiveEntry('a3-7', 'ed-3', 'cat-film', 'best', '듄 (Dune)', {
      subtitle: '드니 빌뇌브',
      imageUrl: 'https://upload.wikimedia.org/wikipedia/en/8/8e/Dune_%282021_film%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      ...ytLink('VXjGcWq6VnM', '[듄] 공식 예고편'),
    }),
    makeArchiveEntry('a3-8', 'ed-3', 'cat-film', 'worst', '이터널스 · 서복', {
      subtitle: '2021 공동 Worst 영화',
      imageUrl: 'https://upload.wikimedia.org/wikipedia/en/9/9b/Eternals_%28film%29_poster.jpeg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      ...ytLink('BdkSkI61aGo', '[이터널스] 메인 예고편'),
    }),
    makeArchiveEntry('a3-9', 'ed-3', 'cat-youtube', 'best', '해쭈 - 〈연애 시절 카톡 읽기〉', {
      subtitle: '해쭈 [HAEJOO]',
      ...ytFull('ICoIrGfDlNk', '사랑을 했다...잘 했다... 연애 극초반 카톡 읽기'),
    }),
    makeArchiveEntry('a3-10', 'ed-3', 'cat-youtube', 'worst', '투모로우바이투게더 - 〈LO$ER=LO♡ER〉 뮤직비디오', {
      subtitle: 'TXT',
      imageUrl: 'https://upload.wikimedia.org/wikipedia/en/6/6a/The_Chaos_Chapter_-_Freeze.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      ...ytLink('JzODRUBBXpc', "TXT 'LO$ER=LO♡ER' Official MV"),
    }),
    makeArchiveEntry('a3-11', 'ed-3', 'cat-meme', 'pick', '스트리트 우먼 파이터', {
      imageUrl: 'https://static.tvmaze.com/uploads/images/medium_portrait/352/882270.jpg',
    }),
    makeArchiveEntry('a3-12', 'ed-3', 'cat-discovery', 'pick', '유포리아 (Euphoria)', {
      subtitle: 'HBO 시리즈',
      imageUrl: 'https://static.tvmaze.com/uploads/images/medium_portrait/621/1552657.jpg',
      ...ytLink('UR4Pxgnm-GA', 'Euphoria Season 1 Trailer'),
    }),
    makeArchiveEntry('a3-13', 'ed-3', 'cat-guilty', 'pick', '유튜버 핫바리'),
    makeArchiveEntry('a3-14', 'ed-3', 'cat-scandal', 'worst', 'K-pop DADDIES'),
    makeArchiveEntry('a3-15', 'ed-3', 'cat-person', 'best', '스우파 리더들 · 앤드류 가필드 · 이영지 · 안산', {
      imageUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/53/Andrew_Garfield_at_the_2026_New_York_Film_Festival-18_%28cropped%29.jpg/330px-Andrew_Garfield_at_the_2026_New_York_Film_Festival-18_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
    }),
    makeArchiveEntry('a3-16', 'ed-3', 'cat-person', 'worst', '염따 · 김선호', {
      imageUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2d/Kim_Seon-ho_Bottega_2026_A.jpg/330px-Kim_Seon-ho_Bottega_2026_A.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
    }),

    // =========================================================================
    // 2회 (2020) — 2020 2nd GRANNY AWARDS
    // =========================================================================
    makeArchiveEntry('a2-1', 'ed-2', 'cat-song', 'best', 'The Weeknd - In Your Eyes', {
      subtitle: '위켄드 · After Hours',
      imageUrl: 'https://upload.wikimedia.org/wikipedia/en/0/05/The_Weeknd_-_In_Your_Eyes_%28Kenny_G_Remix%29.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      ...ytLink('dqRZDebPIGs', 'The Weeknd - In Your Eyes (Official Video)'),
    }),
    makeArchiveEntry('a2-2', 'ed-2', 'cat-song', 'worst', 'NCT 2020 - RESONANCE', {
      subtitle: '엔시티 2020',
      imageUrl: 'https://upload.wikimedia.org/wikipedia/en/4/42/NCT_2020_Resonance_Pt._1_cover.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      ...ytLink('0IpbvXVbBYA', "NCT 2020 엔시티 2020 'RESONANCE' MV"),
    }),
    makeArchiveEntry('a2-3', 'ed-2', 'cat-album', 'best', 'Dua Lipa - Future Nostalgia', {
      subtitle: '두아 리파 정규 2집',
      imageUrl: 'https://upload.wikimedia.org/wikipedia/en/f/f5/Dua_Lipa_-_Future_Nostalgia_%28Official_Album_Cover%29.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      ...ytLink('9HDEHj2yzew', 'Dua Lipa - Physical (Official Video)'),
    }),
    makeArchiveEntry('a2-4', 'ed-2', 'cat-album', 'worst', 'Shawn Mendes - Wonder', {
      subtitle: '숀 멘데스 정규 4집',
      imageUrl: 'https://upload.wikimedia.org/wikipedia/en/6/68/Shawn_Mendes_-_Wonder.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      ...ytLink('fHeQemJJQII', 'Shawn Mendes - Wonder (Official MV)'),
    }),
    makeArchiveEntry('a2-5', 'ed-2', 'cat-series', 'best', '킹덤 시즌 2', {
      subtitle: 'Kingdom · Netflix 시리즈',
      imageUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Title_screen_for_the_Netflix_series%2C_Kingdom.png/330px-Title_screen_for_the_Netflix_series%2C_Kingdom.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
      ...ytLink('mclucQL9egU', '킹덤 시즌 2 | 메인 예고편 | Netflix'),
    }),
    makeArchiveEntry('a2-6', 'ed-2', 'cat-series', 'worst', '스캄 프랑스 시즌 6 · 에밀리, 파리에 가다', {
      subtitle: 'SKAM France S6 · Emily in Paris',
      imageUrl: 'https://static.tvmaze.com/uploads/images/medium_portrait/652/1630937.jpg',
      ...ytLink('A_76mEemEOE', '에밀리, 파리에 가다 | 공식 예고편 | 넷플릭스'),
    }),
    makeArchiveEntry('a2-7', 'ed-2', 'cat-film', 'best', '타오르는 여인의 초상', {
      subtitle: 'Portrait of a Lady on Fire · 셀린 시아마',
      imageUrl: 'https://upload.wikimedia.org/wikipedia/en/c/cb/Portrait_of_a_Lady_on_Fire.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      ...ytLink('rv-m744KKXE', '[타오르는 여인의 초상] 메인 예고편'),
    }),
    makeArchiveEntry('a2-8', 'ed-2', 'cat-film', 'worst', '내가 사랑했던 모든 남자들에게: P.S. 여전히 널 사랑해', {
      subtitle: 'To All the Boys: P.S. I Still Love You (2)',
      imageUrl: 'https://upload.wikimedia.org/wikipedia/en/b/bc/To_All_the_Boys_-_P.S._I_Still_Love_You_official_release_poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      ...ytLink('rj_E5LjlO5c', '내가 사랑했던 모든 남자들에게 2 | 공식 예고편'),
    }),
    makeArchiveEntry('a2-9', 'ed-2', 'cat-youtube', 'best', "NCT U - 90's Love", {
      customCategory: '🎥 올해의 뮤직비디오',
      subtitle: '엔시티 유',
      imageUrl: 'https://upload.wikimedia.org/wikipedia/en/4/42/NCT_2020_Resonance_Pt._1_cover.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      ...ytLink('A5H8zBb3iao', "NCT U 엔시티 유 '90's Love' MV"),
    }),
    makeArchiveEntry('a2-10', 'ed-2', 'cat-youtube', 'worst', 'Cardi B - WAP (feat. Megan Thee Stallion)', {
      customCategory: '🎥 올해의 뮤직비디오',
      subtitle: '카디 비 · 메건 디 스탤리언',
      imageUrl: 'https://upload.wikimedia.org/wikipedia/en/f/f4/Cardi_B_-_WAP_%28feat._Megan_Thee_Stallion%29.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      ...ytLink('hsm4poTWjMs', 'Cardi B - WAP [Official Music Video]'),
    }),
    makeArchiveEntry('a2-11', 'ed-2', 'cat-youtube', 'best', '태민 - 〈이데아 (IDEA)〉 (딩고 뮤직) · 더보이즈 주연 - 〈주문〉 커버 (엠카운트다운)', {
      customCategory: '🎤 올해의 K-POP 영상',
      subtitle: '2020 K-POP 베스트 퍼포먼스 영상',
      ...ytFull('bRrbFjdisM0', '[4K] 태민 - 이데아 (IDEA) | 딩고뮤직 무브렉'),
    }),
    makeArchiveEntry('a2-12', 'ed-2', 'cat-youtube', 'worst', '투모로우바이투게더 - 멜론뮤직어워드 에어로빅 댄스 브레이크', {
      customCategory: '🎤 올해의 K-POP 영상',
      subtitle: 'MMA 2020 Dance Break',
      ...ytFull('8_39MW1ow_Q', '[MMA 2020] TXT Blue Hour (Dance Break Ver.)'),
    }),
    makeArchiveEntry('a2-13', 'ed-2', 'cat-meme', 'pick', '아이돌 인권 운동가 로운'),
    makeArchiveEntry('a2-14', 'ed-2', 'cat-discovery', 'pick', '전종서', {
      customCategory: '💎 올해의 Underrated',
      imageUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bd/Jeon_Jong-seo_in_May_2025.png/330px-Jeon_Jong-seo_in_May_2025.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
    }),
    makeArchiveEntry('a2-15', 'ed-2', 'cat-scandal', 'worst', '카디 비 · 비 (정지훈)', {
      customCategory: '📉 올해의 Overrated',
      imageUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/27/Cardi_B_at_2026_Essence_Festival_of_Culture_02_%28cropped%29_%28cropped%29.jpg/330px-Cardi_B_at_2026_Essence_Festival_of_Culture_02_%28cropped%29_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
    }),
    makeArchiveEntry('a2-16', 'ed-2', 'cat-person', 'best', '두아 리파 (Dua Lipa)', {
      customCategory: '🌟 올해의 아티스트',
      imageUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/66/Dua_Lipa-69798_%28cropped%29.jpg/330px-Dua_Lipa-69798_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
    }),
    makeArchiveEntry('a2-17', 'ed-2', 'cat-person', 'worst', '숀 멘데스 (Shawn Mendes)', {
      customCategory: '🌟 올해의 아티스트',
      imageUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a4/191125_Shawn_Mendes_at_the_2019_American_Music_Awards.png/330px-191125_Shawn_Mendes_at_the_2019_American_Music_Awards.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
    }),
    makeArchiveEntry('a2-18', 'ed-2', 'cat-person', 'best', '김선호 · 도자 캣 (Doja Cat) · 태민', {
      customCategory: '👑 올해의 사람',
      imageUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/29/Doja_Cat_x_Amazon1.1_%28cropped%29.jpg/330px-Doja_Cat_x_Amazon1.1_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
    }),
    makeArchiveEntry('a2-19', 'ed-2', 'cat-person', 'worst', '아미 해머 (Armie Hammer)', {
      customCategory: '👑 올해의 사람',
      imageUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dd/Armie_Hammer_Call_Me_By_Your_Name_Photo_Call_Berlinale_2017_%28cropped%29.jpg/330px-Armie_Hammer_Call_Me_By_Your_Name_Photo_Call_Berlinale_2017_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
    }),

    // =========================================================================
    // 1회 (2019) — 2019 1st GRANNY AWARDS
    // =========================================================================
    makeArchiveEntry('a1-1', 'ed-1', 'cat-song', 'best', 'Lizzo - Truth Hurts', {
      subtitle: '리조',
      imageUrl: 'https://upload.wikimedia.org/wikipedia/en/a/a9/LizzoTruthHurts.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      ...ytLink('P00HMxdsVZI', 'Lizzo - Truth Hurts (Official Video)'),
    }),
    makeArchiveEntry('a1-2', 'ed-1', 'cat-album', 'best', 'Billie Eilish - WHEN WE ALL FALL ASLEEP, WHERE DO WE GO?', {
      subtitle: '빌리 아일리시 데뷔 정규 앨범',
      imageUrl: 'https://upload.wikimedia.org/wikipedia/en/3/38/When_We_All_Fall_Asleep%2C_Where_Do_We_Go%3F.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      ...ytLink('DyDfgMOUjCI', 'Billie Eilish - bad guy'),
    }),
    makeArchiveEntry('a1-3', 'ed-1', 'cat-series', 'best', '엄브렐러 아카데미 (The Umbrella Academy)', {
      customCategory: '📺 베스트 쇼',
      subtitle: 'Netflix 시리즈',
      imageUrl: 'https://static.tvmaze.com/uploads/images/medium_portrait/529/1324589.jpg',
      ...ytLink('0DAmWHxeoKw', 'The Umbrella Academy | Official Trailer'),
    }),
    makeArchiveEntry('a1-4', 'ed-1', 'cat-series', 'best', 'The Late Late Show with James Corden', {
      customCategory: '📺 베스트 쇼',
      subtitle: 'CBS 토크쇼',
      imageUrl: 'https://static.tvmaze.com/uploads/images/medium_portrait/403/1008896.jpg',
    }),
    makeArchiveEntry('a1-5', 'ed-1', 'cat-series', 'best', '눈이 부시게', {
      customCategory: '📺 베스트 쇼',
      subtitle: 'JTBC 드라마',
      imageUrl: 'https://static.tvmaze.com/uploads/images/medium_portrait/181/452567.jpg',
      ...ytLink('bVwG1sdShiY', '눈이 부시게(Dazzling) 12회 엔딩 | JTBC'),
    }),
    makeArchiveEntry('a1-6', 'ed-1', 'cat-series', 'best', '오렌지 이즈 더 뉴 블랙 시즌 7', {
      customCategory: '📺 베스트 쇼',
      subtitle: 'Orange Is the New Black · Netflix',
      imageUrl: 'https://static.tvmaze.com/uploads/images/medium_portrait/203/508250.jpg',
    }),
    makeArchiveEntry('a1-7', 'ed-1', 'cat-series', 'worst', '왕좌의 게임 시즌 8', {
      customCategory: '📺 워스트 쇼',
      subtitle: 'Game of Thrones · HBO',
      imageUrl: 'https://static.tvmaze.com/uploads/images/medium_portrait/498/1245274.jpg',
      ...ytLink('rlR4PJn8b8I', 'Game of Thrones Season 8 Official Trailer'),
    }),
    makeArchiveEntry('a1-8', 'ed-1', 'cat-film', 'best', '조커 (Joker)', {
      subtitle: '토드 필립스',
      imageUrl: 'https://upload.wikimedia.org/wikipedia/en/e/e1/Joker_%282019_film%29_poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      ...ytLink('zAGVQLHvwOY', 'JOKER - Final Trailer'),
    }),
    makeArchiveEntry('a1-9', 'ed-1', 'cat-film', 'worst', '유열의 음악앨범', {
      subtitle: '정지우',
      imageUrl: 'https://upload.wikimedia.org/wikipedia/en/7/7c/Yoo_Yeol%27s_Music_Album_poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
      ...ytLink('JVx1OHrs6iI', '[유열의 음악앨범] 메인 예고편'),
    }),
    makeArchiveEntry('a1-10', 'ed-1', 'cat-youtube', 'best', 'Lizzo - 〈Truth Hurts & Good as Hell〉 (MTV VMAs)', {
      customCategory: '🎤 베스트 라이브',
      subtitle: '2019 MTV Video Music Awards',
      imageUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/16/Lizzo_September_2025.png/330px-Lizzo_September_2025.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
    }),
    makeArchiveEntry('a1-11', 'ed-1', 'cat-youtube', 'worst', '러블리즈 - 〈Sixth Sense〉 (퀸덤)', {
      customCategory: '🎤 워스트 라이브',
      subtitle: 'Mnet 퀸덤 2차 경연',
      imageUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/19/180412_%ED%8F%AC%ED%95%AD%EC%8B%9C%EB%AF%BC%EC%BD%98%EC%84%9C%ED%8A%B8_%EB%9F%AC%EB%B8%94%EB%A6%AC%EC%A6%88_%281%29.jpg/330px-180412_%ED%8F%AC%ED%95%AD%EC%8B%9C%EB%AF%BC%EC%BD%98%EC%84%9C%ED%8A%B8_%EB%9F%AC%EB%B8%94%EB%A6%AC%EC%A6%88_%281%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
      ...ytLink('dAQNGGPGFDY', '[풀버전] Sixth Sense - 러블리즈 @퀸덤'),
    }),
    makeArchiveEntry('a1-12', 'ed-1', 'cat-person', 'best', 'Lizzo · Harry Styles · Timothée Chalamet', {
      customCategory: '👑 베스트 인간',
      imageUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b2/HarryStylesWembley170623_%2865_of_93%29_%2852982678051%29_%28cropped_2%29.jpg/330px-HarryStylesWembley170623_%2865_of_93%29_%2852982678051%29_%28cropped_2%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
    }),
  ];

  function createInitialState() {
    return {
      settings: { activeEditionId: 'ed-8' },
      editions: createDefaultEditions(),
      categories: JSON.parse(JSON.stringify(DEFAULT_CATEGORIES)),
      entries: JSON.parse(JSON.stringify(DEFAULT_ENTRIES)),
    };
  }

  function createCleanCurrentEditionState(prevState) {
    const activeId = prevState?.settings?.activeEditionId || 'ed-8';
    const base = prevState ? JSON.parse(JSON.stringify(prevState)) : createInitialState();
    base.entries = base.entries.filter((e) => e.editionId !== activeId);
    return base;
  }

  return {
    createInitialState,
    createCleanCurrentEditionState,
    defaultRevealIso,
  };
})();
