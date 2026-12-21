import { expect, test } from "vitest";
import { compare, matchAssets } from "../scripts/mindwink-g2.mjs";

const ids = ["releaseA", "releaseB"];
const path = (id: string) => "/_next/static/" + id + "/_buildManifest.js";
const files = (id: string) => new Map([[path(id), "a".repeat(64)]]);
const moves = matchAssets(files(ids[0]), files(ids[1]), ids);
function fixture(id: string, token: string) {
  return [
    '<p>Guia 11</p>',
    '<a href="/cdn-cgi/l/email-protection#' + token + '" data-cfemail="' + token + '">email</a>',
    '<script src="' + path(id) + '"></script>',
    '<script>self.__next_f.push([1,' + JSON.stringify('0:{"b":"' + id + '"}') + '])</script>',
  ].join("");
}
const page = (html: string) => ({ status: 200, location: null, type: "text/html", body: Buffer.from(html) });
const first = page(fixture(ids[0], "01604163"));
const second = fixture(ids[1], "02634260");

test("G2 accepts only equivalent email tokens, Flight IDs and verified asset moves", () => {
  expect(compare(first, page(second), ids, moves)).toBe(true);
  expect(compare(first, page(second.replace("Guia", "Guio")), ids, moves)).toBe(false);
  expect(compare(first, page(second.replace("02634260", "02634261")), ids, moves)).toBe(false);
  expect(compare(first, page(second.replace("_build", "_other")), ids, moves)).toBe(false);
  expect(compare(first, { ...page(second), status: 404 }, ids, moves)).toBe(false);
  expect(compare(page("<p>releaseA</p>"), page("<p>releaseB</p>"), ids)).toBe(false);
  expect(compare(page("a "), page("a\n"), ids)).toBe(false);
});

test("a filename hash never excuses different bytes or an unrelated renamed asset", () => {
  const chunk = (hash: string, content: string) =>
    new Map([["/_next/static/chunks/page-" + hash.repeat(16) + ".js", content.repeat(64)]]);
  expect(matchAssets(chunk("1", "a"), chunk("2", "a"), ids).size).toBe(1);
  expect(() => matchAssets(chunk("1", "a"), chunk("2", "b"), ids)).toThrow();
  expect(() => matchAssets(files(ids[0]), chunk("2", "a"), ids)).toThrow();
});
