/** What each part of the site needs. Edit the files next to this one to change the words. */
export interface Role {
  id: string;
  title: string;
  company: string;
  /** Shown under the company in the list. */
  years: string;
  /** Shown next to the company in the detail. */
  when: string;
  summary: string;
  points: string[];
  tools?: string[];
  /** The role that is open when the screen comes on. Set it on one role only. */
  open?: boolean;
}

export interface Certificate {
  /** Matches the picture in media/img/cert-<id>.webp and the frame on the shelf. */
  id: string;
  title: string;
  issuer: string;
  when: string;
  note?: string;
}

export interface Skill {
  name: string;
  where: string;
}

export interface ContactLine {
  label: string;
  text: string;
  /** Leave this out and the line shows as plain text. */
  href?: string;
}

export interface Fact {
  label: string;
  text: string;
}

/** One name per tower in the server room. A new project needs its name here, and its pictures in media/img/. */
export type ProjectId = 'emulation' | 'court' | 'traffic' | 'malware' | 'purrfect' | 'pi5' | 'annotator';
export interface Project {
  /** Also the address: #court opens the Court Hearings tower. */
  id: ProjectId;
  title: string;
  when: string;
  line: string;
  points: string[];
  tools: string[];
  links: Array<{ text: string; href: string }>;
}

export interface Post {
  title: string;
  topic: string;
  date: string;
  /** media/img/post-<picture>.webp, and which part of it to show. */
  picture: 'board' | 'desk' | 'robot' | 'rack';
  at: string;
  line: string;
  points: string[];
  href: string;
}
