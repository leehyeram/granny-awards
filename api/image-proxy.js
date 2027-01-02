/**
 * Vercel Serverless Function — /api/image-proxy?url=<https-image-url>
 * 인스타 요약 카드 캔버스(PNG 저장)에서 외부 포스터/썸네일이 CORS로 막히지 않도록 중계합니다.
 */
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');

  const rawUrl = String(req.query?.url || '').trim();
  if (!/^https:\/\//i.test(rawUrl)) {
    return res.status(400).send('Invalid URL');
  }

  try {
    const parsed = new URL(rawUrl);
    // 안전을 위해 로컬/사설 IP 차단
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host.startsWith('127.') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host === '::1'
    ) {
      return res.status(403).send('Blocked host');
    }

    const upstream = await fetch(rawUrl, {
      headers: {
        'User-Agent': 'GrannyAwardsArchive/1.0',
        Accept: 'image/*,*/*;q=0.8',
      },
      redirect: 'follow',
    });

    if (!upstream.ok) {
      return res.status(upstream.status).send('Upstream error');
    }

    const contentType = upstream.headers.get('content-type') || 'image/jpeg';
    if (!contentType.startsWith('image/')) {
      return res.status(415).send('Not an image');
    }

    const buffer = Buffer.from(await upstream.arrayBuffer());
    res.setHeader('Content-Type', contentType);
    return res.status(200).send(buffer);
  } catch (err) {
    return res.status(502).send('Proxy failed');
  }
}
