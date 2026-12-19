import type { Challenge, Lang, Module } from "@/types";
import { downloadBlob, downloadText, previewHtml, slug } from "@/lib/download";
import { buildDeck, deckToHtml, deckToMarkdown } from "./slides";
import { bigOSheetHtml, bigOSheetMd, examSheetHtml, examSheetMd, translationCardHtml, translationCardMd } from "./tools";
import { buildStarterBundle } from "./bundle";

const HTML = "text/html";
const MD = "text/markdown";

export const exporters = {
  deckHtml(mods: Module[], title?: string) {
    const d = buildDeck(mods, title);
    downloadText(`${slug(d.title)}-slides.html`, deckToHtml(d), HTML);
    return d.slides.length;
  },
  deckPreview(mods: Module[], title?: string) {
    previewHtml(deckToHtml(buildDeck(mods, title)));
  },
  deckMd(mods: Module[], title?: string) {
    const d = buildDeck(mods, title);
    downloadText(`${slug(d.title)}-slides.md`, deckToMarkdown(d), MD);
    return d.slides.length;
  },
  examHtml(mods: Module[], title: string) {
    downloadText(`${slug(title)}-exam-sheet.html`, examSheetHtml(mods, title), HTML);
  },
  examMd(mods: Module[], title: string) {
    downloadText(`${slug(title)}-exam-sheet.md`, examSheetMd(mods, title), MD);
  },
  bigOHtml() {
    downloadText("big-o-complexity-sheet.html", bigOSheetHtml(), HTML);
  },
  bigOMd() {
    downloadText("big-o-complexity-sheet.md", bigOSheetMd(), MD);
  },
  cardHtml() {
    downloadText("js-ts-py-rs-translation-card.html", translationCardHtml(), HTML);
  },
  cardMd() {
    downloadText("js-ts-py-rs-translation-card.md", translationCardMd(), MD);
  },
  bundle(langs: Lang[], challenges: Challenge[], name = "lattice-starter-bundle") {
    downloadBlob(`${name}.zip`, buildStarterBundle(langs, challenges));
  },
};
