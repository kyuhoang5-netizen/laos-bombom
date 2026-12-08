const SUPABASE_URL = 'https://gmaohplhyhoydwvskzst.supabase.co';
const SUPABASE_KEY = 'sb_publishable_CKtgpaZ_3tEXyucROkPsVA_NVUIMB6B';

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[ch]);
}
function plain(value) {
  return String(value ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}
function xml(value) {
  return String(value ?? '').replace(/[<>&'"]/g, ch => ({
    '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;'
  })[ch]);
}
function page(body, status = 200, noindex = false) {
  return new Response(body, {
    status,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'x-content-type-options': 'nosniff',
      'cache-control': status === 200 ? 'public, max-age=300, s-maxage=900' : 'no-store',
      ...(noindex ? { 'x-robots-tag': 'noindex, nofollow' } : {})
    }
  });
}

export async function onRequestGet({ request, params }) {
  const id = String(params.id ?? '');
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(id)) {
    return page('<!doctype html><html lang="ko"><meta charset="utf-8"><title>페이지를 찾을 수 없습니다 | 라오스 봄봄</title><h1>페이지를 찾을 수 없습니다.</h1><a href="/">봄봄 홈페이지로</a></html>', 404, true);
  }

  const api = new URL(`${SUPABASE_URL}/rest/v1/reviews`);
  api.searchParams.set('select', 'id,title,body,created_at');
  api.searchParams.set('id', `eq.${id}`);
  api.searchParams.set('status', 'eq.published');
  api.searchParams.set('limit', '1');

  let result;
  try {
    result = await fetch(api.toString(), {
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        Accept: 'application/json'
      }
    });
  } catch {
    return page('<!doctype html><html lang="ko"><meta charset="utf-8"><title>일시적인 오류 | 라오스 봄봄</title><h1>잠시 후 다시 이용해 주세요.</h1><a href="/">봄봄 홈페이지로</a></html>', 503, true);
  }

  if (!result.ok) {
    return page('<!doctype html><html lang="ko"><meta charset="utf-8"><title>페이지를 불러올 수 없습니다 | 라오스 봄봄</title><h1>후기를 불러오지 못했습니다.</h1><a href="/">봄봄 홈페이지로</a></html>', 503, true);
  }

  const rows = await result.json();
  const review = rows?.[0];
  if (!review) {
    return page('<!doctype html><html lang="ko"><meta charset="utf-8"><title>후기를 찾을 수 없습니다 | 라오스 봄봄</title><meta name="robots" content="noindex,follow"><h1>공개된 후기가 아니거나 삭제된 글입니다.</h1><a href="/#reviews">여행후기 목록으로</a></html>', 404, true);
  }

  const title = plain(review.title) || '라오스 여행후기';
  const description = plain(review.body).slice(0, 155) || '라오스 봄봄 여행후기';
  const canonical = `https://laosbombom.com/reviews/${encodeURIComponent(String(review.id))}`;
  const date = review.created_at ? new Date(review.created_at) : null;
  const dateText = date && !Number.isNaN(date.getTime())
    ? date.toLocaleDateString('ko-KR', { timeZone: 'Asia/Vientiane' })
    : '';
  const dateIso = date && !Number.isNaN(date.getTime()) ? date.toISOString() : undefined;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: title,
    description,
    datePublished: dateIso,
    author: { '@type': 'Organization', name: '라오스 봄봄' },
    publisher: { '@type': 'Organization', name: '라오스 봄봄' },
    mainEntityOfPage: canonical
  };
  const jsonLdText = JSON.stringify(jsonLd).replace(/</g, '\\u003c');

  return page(`<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} | 라오스 봄봄 여행후기</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(canonical)}">
<meta name="robots" content="index,follow">
<meta property="og:type" content="article">
<meta property="og:site_name" content="라오스 봄봄">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta name="twitter:card" content="summary">
<script type="application/ld+json">${jsonLdText}</script>
<style>
*{box-sizing:border-box}body{margin:0;background:#f5f1e8;color:#203139;font-family:Arial,"Noto Sans KR",sans-serif;line-height:1.8}
main{max-width:850px;margin:42px auto;padding:0 18px}.brand{font-weight:800;color:#16877e;text-decoration:none}
article{margin-top:18px;background:#fffdf8;border:1px solid #e5e1d7;border-radius:14px;padding:clamp(22px,5vw,42px)}
h1{font-size:clamp(26px,5vw,38px);line-height:1.35;color:#142b35;margin:12px 0}
.date{font-size:13px;color:#718087;border-bottom:1px solid #e5e1d7;padding-bottom:18px}
.body{white-space:pre-wrap;overflow-wrap:anywhere;margin-top:24px;line-height:2}
.back{display:inline-block;margin-top:22px;padding:10px 16px;border-radius:6px;background:#16877e;color:white;text-decoration:none;font-weight:700}
</style>
</head>
<body><main>
<a class="brand" href="/">라오스 봄봄 · LAOS TRAVEL GUIDE</a>
<article>
<div class="date">라오스 봄봄 여행후기${dateText ? ` · ${esc(dateText)}` : ''}</div>
<h1>${esc(title)}</h1>
<div class="body">${esc(review.body)}</div>
<a class="back" href="/#reviews">여행후기 목록으로</a>
</article>
</main></body></html>`);
}
