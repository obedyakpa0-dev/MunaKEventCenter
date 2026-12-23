const routes = ['','about','services','gallery','booking','contact','faq','privacy'];
export default function sitemap() {
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'https://example.com';
  return routes.map((route) => ({ url: `${base.replace(/\/$/, '')}/${route}`.replace(/\/$/, route ? '' : '/'), lastModified: new Date(), changeFrequency: route ? 'monthly' : 'weekly', priority: route ? 0.7 : 1 }));
}
