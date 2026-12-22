type GuideStructuredDataProps = {
  url: string;
  locale: "pt-PT" | "en";
  title: string;
  answer: string;
  reviewed?: string;
};

export function GuideStructuredData({ url, locale, title, answer, reviewed }: GuideStructuredDataProps) {
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        "@id": `${url}#article`,
        headline: title,
        description: answer,
        inLanguage: locale,
        url,
        ...(reviewed && { dateModified: reviewed }),
        mainEntityOfPage: { "@id": url },
        publisher: { "@type": "Organization", name: "Mindwink" },
      },
      {
        "@type": "FAQPage",
        "@id": url,
        inLanguage: locale,
        mainEntity: [{
          "@type": "Question",
          name: title,
          acceptedAnswer: { "@type": "Answer", text: answer },
        }],
      },
    ],
  };

  return <script type="application/ld+json" dangerouslySetInnerHTML={{
    __html: JSON.stringify(data).replace(/</g, "\\u003c"),
  }} />;
}
