export interface Pic { img?: string; art?: string; cap: string }
export interface Project {
  slug: string; name: string; year: string; role: string;
  /** The name of the case, and one plain sentence for the résumé and search engines */
  title: string; short: string;
  /** The two cards to match on the evidence board. Only the first three projects have them. */
  need?: string; fix?: string;
  problem: string; built: string; result: string; tools: string; link: [label: string, url: string] | null; pics: Pic[];
}
export interface Social { name: string; handle: string; url: string; mark: string; colour: string }
export interface Book { title: string; shape: string; colour: string; skills: string; used: string }
export type Row = [title: string, text: string, points?: string[]];
export interface Content {
  name: string; role: string; place: string; intro: string; email: string;
  social: Social[]; projects: Project[]; books: Book[];
  career: [when: string, what: string, where: string][];
  /** For the résumé and the hire page: who this is in three sentences, the same at a glance, and the skills in groups */
  pitch: string; glance: Row[]; stack: Row[];
  jobs: Row[]; education: Row[]; certificates: Row[]; how: Row[];
  cat: { name: string; facts: string[] }; next: { note: string; want: string };
  /** Parts Atul has not confirmed yet. The live build fails until this list is empty. */
  drafts: string[];
}
