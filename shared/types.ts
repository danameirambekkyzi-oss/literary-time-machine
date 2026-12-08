export type EraId =
  | 'antiquity'
  | 'middle-ages'
  | 'renaissance'
  | 'classicism'
  | 'romanticism'
  | 'realism'
  | 'xx';

export interface Relation {
  name: string;
  text: string;
}

export interface Character {
  id: string;
  name: string;
  shortName: string;
  work: string;
  workId: string;
  author: string;
  authorId: string;
  era: EraId;
  year: string;
  gender: 'm' | 'f';
  tagline: string;
  /** Подлинная цитата из произведения (только проверенные строки). */
  quote?: { text: string; source: string };
  bio: string;
  characteristic: string;
  traits: string[];
  relations: Relation[];
  events: string[];
  context: string;
  presentation: {
    setting: string;
    costume: string;
    script: string[];
  };
  persona: {
    worldview: string;
    speech: string;
    momentInStory: string;
    keyFacts: string[];
  };
  greeting: string;
  voice: { gemini: string; pitch: number; rate: number };
  palette: [string, string];
}
