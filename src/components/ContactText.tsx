const address = "hello@mindwink.cognixhub.com";

// Keep translations as React text. Only the fixed public address is raw HTML.
export function ContactText({ text }: { text: string }) {
  const parts = text.split(address);
  if (parts.length === 1) return text;
  return parts.flatMap((part, i) => i === 0 ? [part] : [
    <span key={i} style={{ overflowWrap: "anywhere" }} dangerouslySetInnerHTML={{ __html: `<!--email_off-->${address}<!--/email_off-->` }} />,
    part,
  ]);
}
