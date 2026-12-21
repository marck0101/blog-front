// Texto de apresentação do tema ou da season (src/seo/intros.js), o mesmo do prerender
export default function PageIntro({ html }) {
  if (!html) return null;
  return (
    <div
      data-testid="page-intro"
      className="mt-12 prose dark:prose-invert max-w-none"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
