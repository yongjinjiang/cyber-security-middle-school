import { learnerHome, type UserProfile } from "../profile/profile";

// Every *.html file in this folder is one slide, ordered by file name.
// See README.md here for the slide format.
const sources = import.meta.glob("./*.html", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

export interface Slide {
  id: string;
  command: string;
  title: string;
  tagline: string;
  hue: number;
  tries: string[];
  html: string;
}

export function parseSlide(file: string, source: string): Slide {
  const id = file
    .replace(/^.*\//, "")
    .replace(/\.html$/, "")
    .replace(/^\d+-/, "");
  // Attribute values may contain ">" (e.g. data-try="echo hi > f"), so match quoted values.
  const open = source.match(/<article\b((?:\s+[\w-]+="[^"]*")*)\s*>/);
  const close = source.lastIndexOf("</article>");
  if (!open || open.index === undefined || close < 0)
    throw new Error(`Slide ${file} needs one <article> element.`);
  const attrs: Record<string, string> = {};
  for (const [, name, value] of open[1].matchAll(/([\w-]+)="([^"]*)"/g))
    attrs[name] = decode(value);
  if (!attrs["data-command"] || !attrs["data-title"])
    throw new Error(`Slide ${file} needs data-command and data-title.`);
  return {
    id,
    command: attrs["data-command"],
    title: attrs["data-title"],
    tagline: attrs["data-tagline"] || "",
    hue: Number(attrs["data-hue"]) || 285,
    tries: (attrs["data-try"] || "")
      .split("|")
      .map((t) => t.trim())
      .filter(Boolean),
    html: source.slice(open.index + open[0].length, close).trim(),
  };
}

function decode(text: string): string {
  return text
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&amp;", "&");
}

export const slideFiles = Object.keys(sources).sort();

export function loadSlides(profile: UserProfile): Slide[] {
  const fill = (text: string) =>
    text
      .replaceAll("{user}", profile.username)
      .replaceAll("{home}", learnerHome(profile));
  return slideFiles.map((file) => {
    const slide = parseSlide(file, sources[file]);
    return {
      ...slide,
      tries: slide.tries.map(fill),
      html: fill(slide.html),
    };
  });
}
