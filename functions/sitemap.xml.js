const SUPABASE_URL = 'https://gmaohplhyhoydwvskzst.supabase.co';
const SUPABASE_KEY = 'sb_publishable_CKtgpaZ_3tEXyucROkPsVA_NVUIMB6B';
const SITE = 'https://laosbombom.com';

export async function onRequestGet() {
  const urls = [{ loc: `${SITE}/`, lastmod: new Date().toISOString().slice(0, 10) }];
  const api = new URL(`${SUPABASE_URL}/rest/v1/reviews`);
  api.searchParams.set('select', 'id,created_at');
  api.searchParams.set('status', 'eq.published');
  api.searchParams.set('order', 'created_at.desc');
  api.searchParams.set('limit', '1000');

  try {
    const response = await fetch(api.toString(), {
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        Accept: 'application/json'
      }
    });
    if (!response.ok) {
      return new Response('Unable to load published reviews for sitemap', {
        status: 502,
        headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' }
      });
    }
    const reviews = await response.json();
    for (const review of reviews || []) {
      if (review.id === null || review.id === undefined) continue;
      const id = encodeURIComponent(String(review.id));
      const lastmod = review.created_at ? new Date(review.created_at).toISOString().slice(0, 10) : '';
      urls.push({ loc: `${SITE}/reviews/${id}`, lastmod });
    }
  } catch {
    return new Response('Unable to load published reviews for sitemap', {
      status: 502,
      headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' }
    });
  }

  const entries = urls.map(item =>
    `<url><loc>${item.loc.replace(/&/g, '&amp;')}</loc>${item.lastmod ? `<lastmod>${item.lastmod}</lastmod>` : ''}</url>`
  ).join('');
  const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries}</urlset>`;
  return new Response(xml, {
    headers: {
      'content-type': 'application/xml; charset=utf-8',
      'cache-control': 'public, max-age=300, s-maxage=900',
      'x-content-type-options': 'nosniff'
    }
  });
}
