import { MetadataRoute } from 'next'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://www.najahipro.com';

  const staticRoutes = [
    '',         // الصفحة الرئيسية
    '/about',   // من نحن
    '/contact', // اتصل بنا
    '/privacy', // سياسة الخصوصية
    '/terms',   // شروط الاستخدام
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: 'monthly' as const,
    priority: route === '' ? 1 : 0.5,
  })) as MetadataRoute.Sitemap;

  return staticRoutes;
}