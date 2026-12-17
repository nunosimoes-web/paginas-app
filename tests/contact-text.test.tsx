import { expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ContactText } from "../src/components/ContactText";

it("protects each public address and still escapes surrounding text", () => {
  const address = "hello@mindwink.cognixhub.com";
  const marked = `<span style="overflow-wrap:anywhere"><!--email_off-->${address}<!--/email_off--></span>`;
  expect(renderToStaticMarkup(<ContactText text={`<b>${address} & ${address}.`} />))
    .toBe(`&lt;b&gt;${marked} &amp; ${marked}.`);
  expect(renderToStaticMarkup(<ContactText text="plain" />)).toBe("plain");
});
