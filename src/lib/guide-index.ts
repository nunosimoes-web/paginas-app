import { guides } from "./guides";
import { journal, journalUrls } from "./journal-guide";
import { CANONICAL_URL } from "./site";
import { psychologyGuides } from "./psychology-guides";
import {
  therapyJournalNotesAnswer,
  therapyJournalNotesPath,
  therapyJournalNotesTitle,
} from "./therapy-journal-notes";

type GuideIndexEntry = {
  url: string;
  title: string;
  answer: string;
  alternates?: { languages: typeof journalUrls };
};

export const guideIndex: readonly GuideIndexEntry[] = [
  ...guides.map(({ slug, title, answer }) => ({
    url: `${CANONICAL_URL}/guias/${slug}`,
    title,
    answer,
  })),
  ...(["pt-PT", "en"] as const).map(locale => ({
    url: journalUrls[locale],
    title: journal[locale].title,
    answer: journal[locale].answer,
    alternates: { languages: journalUrls },
  })),
  {
    url: CANONICAL_URL + therapyJournalNotesPath,
    title: therapyJournalNotesTitle,
    answer: therapyJournalNotesAnswer,
  },
  ...psychologyGuides.map(({ slug, title, answer }) => ({
    url: `${CANONICAL_URL}/guias/${slug}`,
    title,
    answer,
  })),
];
