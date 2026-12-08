const SUPABASE_URL = 'https://gmaohplhyhoydwvskzst.supabase.co';
const SUPABASE_KEY = 'sb_publishable_CKtgpaZ_3tEXyucROkPsVA_NVUIMB6B';
const SITE = 'https://laosbombom.com';

function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

export async function onRequestGet({ params }) {
  const slug = String(params.slug || '');
  if (!slug || slug.length > 180) return new Response('Not found', { status: 404 });
  const api = new URL(`${SUPABASE_URL}/rest/v1/travel_tips`);
  api.searchParams.set('select', 'slug,title,category,summary,content,cover_image_url,published_at,updated_at,is_published');
  api.searchParams.set('slug', `eq.${slug}`);
  api.searchParams.set('is_published', 'eq.true');
  api.searchParams.set('limit', '1');

  let tip;
  try {
    const response = await fetch(api.toString(), {
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, Accept: 'application/json' }
    });
    if (!response.ok) return new Response('Unable to load travel guide', { status: 502 });
    const rows = await response.json();
    tip = rows && rows[0];
  } catch {
    return new Response('Unable to load travel guide', { status: 502 });
  }
  if (!tip) return new Response('Not found', { status: 404, headers: { 'cache-control': 'no-store' } });

  const title = escapeHtml(tip.title || '라오스 여행 정보 | 라오스 봄봄');
  const description = escapeHtml(tip.summary || (tip.content || '').slice(0, 150));
  const canonical = `${SITE}/travel-tips/${encodeURIComponent(tip.slug)}`;
  const image = tip.cover_image_url ? `<meta property="og:image" content="${escapeHtml(tip.cover_image_url)}">` : '';
  const date = tip.published_at || tip.updated_at;
  const dateText = date ? new Date(date).toLocaleDateString('ko-KR', { timeZone: 'Asia/Vientiane' }) : '';
  const content = escapeHtml(tip.content || '').replace(/\r?\n/g, '<br>');
  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org', '@type': 'Article', headline: tip.title,
    description: tip.summary || '', datePublished: tip.published_at || undefined,
    dateModified: tip.updated_at || tip.published_at || undefined,
    mainEntityOfPage: canonical, author: { '@type': 'Organization', name: '라오스 봄봄' },
    publisher: { '@type': 'Organization', name: '라오스 봄봄' }, image: tip.cover_image_url || undefined
  }).replace(/</g, '\\u003c');

  const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} | 라오스 봄봄</title><meta name="description" content="${description}"><link rel="canonical" href="${canonical}"><meta property="og:type" content="article"><meta property="og:title" content="${title}"><meta property="og:description" content="${description}"><meta property="og:url" content="${canonical}">${image}<script type="application/ld+json">${jsonLd}</script><style>body{margin:0;background:#f5f1e8;color:#203139;font-family:Arial,'Noto Sans KR',sans-serif;line-height:1.9}.wrap{max-width:850px;margin:35px auto;padding:28px;background:#fffdf8;border-radius:14px}.brand{color:#16877e;font-weight:bold}h1{color:#142b35;line-height:1.35}.meta{color:#718087;font-size:13px}.summary{font-size:17px;color:#52636a}.cover{display:block;width:100%;height:auto;max-height:430px;object-fit:cover;border-radius:10px;margin:22px 0}.content{font-size:16px;overflow-wrap:anywhere}.back{display:inline-block;margin-top:28px;color:#16877e;font-weight:bold}@media(max-width:600px){.wrap{margin:12px;padding:20px}}</style></head><body><main class="wrap"><div class="brand">라오스 봄봄 · LAOS TRAVEL GUIDE</div><p class="meta">${escapeHtml(tip.category || '라오스 여행 정보')}${dateText ? ` · ${escapeHtml(dateText)}` : ''}</p><h1>${title}</h1><p class="summary">${description}</p>${tip.cover_image_url ? `<img class="cover" src="${escapeHtml(tip.cover_image_url)}" alt="${title}">` : ''}<article class="content">${content}</article><a class="back" href="/">라오스 봄봄 홈페이지로 돌아가기</a></main></body></html>`;
  return new Response(html, {
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300, s-maxage=900', 'x-content-type-options': 'nosniff' }
  });
}
