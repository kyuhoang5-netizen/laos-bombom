const SUPABASE_URL = 'https://gmaohplhyhoydwvskzst.supabase.co';
const SUPABASE_KEY = 'sb_publishable_CKtgpaZ_3tEXyucROkPsVA_NVUIMB6B';
const SITE = 'https://laosbombom.com';

async function fetchRows(table, params) {
  const api = new URL(`${SUPABASE_URL}/rest/v1/${table}`);
  for (const [key, value] of Object.entries(params)) api.searchParams.set(key, value);
  const response = await fetch(api.toString(), {
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      Accept: 'application/json'
    }
  });
  if (!response.ok) throw new Error(`Unable to load ${table} for sitemap (${response.status})`);
  return response.json();
}

export async function onRequestGet() {
  const urls = [{ loc: `${SITE}/`, lastmod: new Date().toISOString().slice(0, 10) }];
  try {
    const [tips, reviews] = await Promise.all([
      fetchRows('travel_tips', {
        select: 'slug,published_at,updated_at,created_at',
        is_published: 'eq.true',
        order: 'published_at.desc.nullslast',
        limit: '1000'
      }),
      fetchRows('reviews', {
        select: 'id,created_at',
        status: 'eq.published',
        order: 'created_at.desc',
        limit: '1000'
      })
    ]);

    for (const tip of tips || []) {
      if (!tip.slug) continue;
      const last = tip.updated_at || tip.published_at || tip.created_at;
      const lastmod = last ? new Date(last).toISOString().slice(0, 10) : '';
      urls.push({ loc: `${SITE}/travel-tips/${encodeURIComponent(String(tip.slug))}`, lastmod });
    }
    for (const review of reviews || []) {
      if (review.id === null || review.id === undefined) continue;
      const lastmod = review.created_at ? new Date(review.created_at).toISOString().slice(0, 10) : '';
      urls.push({ loc: `${SITE}/reviews/${encodeURIComponent(String(review.id))}`, lastmod });
    }
  } catch (error) {
    return new Response(`Unable to build sitemap: ${error.message}`, {
      status: 502,
      headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' }
    });
  }

  const escapeXml = value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
  const entries = urls.map(item => `<url><loc>${escapeXml(item.loc)}</loc>${item.lastmod ? `<lastmod>${escapeXml(item.lastmod)}</lastmod>` : ''}</url>`).join('');
  const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries}</urlset>`;
  return new Response(xml, {
    headers: {
      'content-type': 'application/xml; charset=utf-8',
      'cache-control': 'public, max-age=300, s-maxage=900',
      'x-content-type-options': 'nosniff'
    }
  });
}
