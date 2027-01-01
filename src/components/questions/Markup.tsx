export function Markup({ text }: { text: string }) {
  const parts = text.split(/(\*[^*]+\*)/gu)
  return (
    <>
      {parts.map((part, index) =>
        part.startsWith('*') && part.endsWith('*') ? (
          <strong key={`${part}-${index}`} className="text-brand-700">
            {part.slice(1, -1)}
          </strong>
        ) : (
          part
        ),
      )}
    </>
  )
}
