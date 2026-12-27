/**
 * Vercel Serverless Function — /api/youtube-search?q=<keyword>
 * API 키 없이 YouTube 검색 결과 상위 5개(제목, 채널, 길이, 썸네일, 링크)를 반환합니다.
 */
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');

  const q = String(req.query?.q || '').trim();
  if (!q) {
    return res.status(200).json({ items: [] });
  }

  try {
    const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
    const response = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        'Accept-Language': 'ko-KR,ko;q=0.9,en-US;q=0.8',
      },
    });
    const html = await response.text();
    const match = html.match(/var ytInitialData = (\{.*?\});<\/script>/);
    if (!match) {
      return res.status(200).json({ items: [] });
    }

    const data = JSON.parse(match[1]);
    const sections =
      data?.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer
        ?.contents || [];

    const items = [];
    for (const sec of sections) {
      const contents = sec?.itemSectionRenderer?.contents || [];
      for (const entry of contents) {
        const vr = entry?.videoRenderer;
        if (!vr?.videoId) continue;
        const vid = vr.videoId;
        items.push({
          id: vid,
          title: vr.title?.runs?.[0]?.text || vr.title?.simpleText || '',
          channel: vr.ownerText?.runs?.[0]?.text || vr.longBylineText?.runs?.[0]?.text || '',
          duration: vr.lengthText?.simpleText || '',
          thumbnail: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
          url: `https://www.youtube.com/watch?v=${vid}`,
        });
        if (items.length >= 5) break;
      }
      if (items.length >= 5) break;
    }

    return res.status(200).json({ items });
  } catch (err) {
    return res.status(200).json({ items: [], error: err.message });
  }
}
