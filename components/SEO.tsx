import React from 'react';

interface SEOProps {
  title: string;
  description: string;
  keywords?: string;
  canonical?: string;
  ogType?: string;
  ogImage?: string;
}

export default function SEO({
  title,
  description,
  keywords,
  canonical,
  ogType = 'website',
  ogImage = '/og-image.png'
}: SEOProps) {
  const defaultTitle = title.includes('najhi pro') ? title : `${title} | najhi pro`;
  const defaultKeywords = keywords || 'pdf converter, merge pdf, split pdf, convert pdf to word, protect pdf, unlock pdf, repair pdf, compress pdf, convert pdf to excel, pdf to jpg';
  const siteUrl = 'https://najahipro.com';

  return (
    <>
      <title>{defaultTitle}</title>
      <meta name="description" content={description} />
      <meta name="keywords" content={defaultKeywords} />
      
      {/* Open Graph / Facebook */}
      <meta property="og:type" content={ogType} />
      <meta property="og:title" content={defaultTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={ogImage} />
      
      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={defaultTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImage} />

      {canonical && <link rel="canonical" href={`${siteUrl}${canonical}`} />}
      
      {/* Additional crawler directives */}
      <meta name="robots" content="index, follow" />
    </>
  );
}
