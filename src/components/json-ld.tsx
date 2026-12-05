// Structured data for search engines (schema.org JSON-LD): who the brand is, what each tee costs. "<" is escaped so no
// text in the data can close the script tag.
export function JsonLd({ dados }: { dados: Record<string, unknown> }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(dados).replace(/</g, "\\u003c") }} />;
}
