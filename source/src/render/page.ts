/**
 * Writes the words into index.html at build time, so the page has its full text before any script runs.
 * The words come from src/content.
 */
import { experience } from '../content/experience.ts';
import { skills } from '../content/skills.ts';
import { board, certificates, summary } from '../content/education.ts';
import { projects } from '../content/projects.ts';
import { blogLine, posts } from '../content/posts.ts';
import { contact, intro, name, robot, role } from '../content/profile.ts';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const out = (href: string) => (/^https?:/.test(href) ? ' rel="noopener" target="_blank"' : '');
const nav: Array<[string, string]> = [
  ['home', 'Home'],
  ['projects', 'Projects'],
  ['blog', 'Blog'],
  ['about', 'About'],
  ['contact', 'Contact'],
];

const header = `
<a class="skip" href="#read" data-skip>Skip to the text</a>
<header class="bar">
  <a class="bar-name" href="#home">${esc(name)}</a>
  <nav aria-label="Rooms">${nav.map(([id, t]) => `<a href="#${id}" data-nav="${id}">${t}</a>`).join('')}</nav>
  <a class="back" href="#about" data-back>Back to the room</a>
</header>`;

const plan = `
<nav class="plan" aria-hidden="true">
  ${(['projects', 'about', 'blog', 'home'] as const).map((id) => `<a tabindex="-1" class="plan-${id}" href="#${id}" data-plan="${id}">${id[0]!.toUpperCase()}${id.slice(1)}</a>`).join('')}
</nav>`;

const home = `
<section id="home" class="place" data-place="home" aria-labelledby="t-home">
  <div class="title" data-caps>
    <div class="cap on" data-cap=""><h1 id="t-home" tabindex="-1">${esc(name)}</h1><p>${esc(role)}</p></div>
    <div class="cap" data-cap="projects" aria-hidden="true"><b>Projects</b><p>Security research, web apps and small tools</p></div>
    <div class="cap" data-cap="about" aria-hidden="true"><b>About me</b><p>Where I have worked, what I studied, and how to reach me</p></div>
    <div class="cap" data-cap="blog" aria-hidden="true"><b>Blog</b><p>Research and notes on hardware testing and small business security</p></div>
    <div class="cap" data-cap="robot" aria-hidden="true"><b>${esc(robot.name)}</b><p>${esc(robot.line)}</p></div>
  </div>
</section>
<section id="robot" class="place side" data-place="robot" aria-labelledby="t-robot">
  <div class="words">
    <h2 id="t-robot" tabindex="-1">${esc(robot.name)}</h2><p>${esc(robot.line)}</p>
    <dl class="facts">${robot.facts.map((f) => `<div><dt>${esc(f.label)}</dt><dd>${esc(f.text)}</dd></div>`).join('')}</dl>
  </div>
</section>`;

const about = `
<section id="about" class="place" data-place="about" aria-labelledby="t-about">
  <div class="note" data-caps>
    <div class="cap on" data-cap=""><h2 id="t-about" tabindex="-1">${esc(name)}</h2><p>${esc(intro)}</p></div>
    <div class="cap" data-cap="education" aria-hidden="true"><b>Education</b><p>${esc(summary)}</p></div>
    <div class="cap" data-cap="skills" aria-hidden="true"><b>Skills</b><p>Each drawer is something I have used at work or in my own projects. Open one to see where.</p></div>
    <div class="cap" data-cap="experience" aria-hidden="true"><b>Experience</b><p>Five roles, 2019 to 2025. Click the screen to go inside.</p></div>
    <div class="cap" data-cap="contact" aria-hidden="true"><b>Contact</b><p>The letter on my desk</p></div>
  </div>
</section>`;

const work = `
<section id="experience" class="place screen" data-place="experience" aria-labelledby="t-experience">
  <div class="screen-in">
    <h2 id="t-experience" tabindex="-1">Experience</h2>
    <ol class="roles">${experience
      .map(
        (r) => `
      <li class="role${r.open ? ' on' : ''}" id="role-${r.id}">
        <h3><button type="button" aria-expanded="${r.open ? 'true' : 'false'}" aria-controls="job-${r.id}"><b>${esc(r.title)}</b><span>${esc(r.company)}</span><span>${esc(r.years)}</span></button></h3>
        <div class="job" id="job-${r.id}">
          <p class="job-title" aria-hidden="true">${esc(r.title)}</p>
          <p class="job-when"><b>${esc(r.company)}</b><span>${esc(r.when)}</span></p>
          <p class="job-sum">${esc(r.summary)}</p>
          <ul>${r.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
          ${r.tools ? `<p class="job-tools"><b>Tools</b>${esc(r.tools.join(', '))}</p>` : ''}
        </div>
      </li>`,
      )
      .join('')}
    </ol>
  </div>
</section>`;

const education = `
<section id="education" class="place" data-place="education" aria-labelledby="t-education">
  <div class="sheet">
    <h2 id="t-education" tabindex="-1">Education</h2>
    <p class="hint" data-hint>Choose a frame to read it.</p>
    <ul class="frames">${certificates
      .map(
        (c) => `
      <li><button type="button" class="frame" data-cert="${c.id}"><img src="./media/img/cert-${c.id}-s.webp" alt="" loading="lazy" decoding="async"><span class="frame-t"><b>${esc(c.title)}</b><span>${esc(c.issuer)}</span><span>${esc(c.when)}${c.note ? `. ${esc(c.note)}.` : ''}</span></span></button></li>`,
      )
      .join('')}
      <li class="frame-board"><b>${esc(board.title)}</b><span>${esc(board.text)}</span></li>
    </ul>
  </div>
</section>`;

const drawers = `
<section id="skills" class="place" data-place="skills" aria-labelledby="t-skills">
  <div class="sheet">
    <h2 id="t-skills" tabindex="-1">Skills</h2>
    <p class="hint">Open a drawer to see where I have used it.</p>
    <ul class="drawers">${skills
      .map(
        (s, i) => `
      <li><button type="button" class="drawer" data-drawer="${i}" aria-expanded="false" aria-controls="skill-${i}">${esc(s.name)}</button><p id="skill-${i}" class="drawer-w"><b aria-hidden="true">${esc(s.name)}</b>${esc(s.where)}</p></li>`,
      )
      .join('')}
    </ul>
  </div>
</section>`;

const letter = `
<section id="contact" class="place side" data-place="contact" aria-labelledby="t-contact">
  <div class="words">
    <h2 id="t-contact" tabindex="-1">Contact</h2><p>You can reach me here.</p>
    <dl class="facts">${contact.map((c) => `<div><dt>${esc(c.label)}</dt><dd>${c.href ? `<a href="${c.href}"${out(c.href)}>${esc(c.text)}</a>` : esc(c.text)}</dd></div>`).join('')}</dl>
  </div>
</section>`;

const hall = `
<section id="projects" class="place" data-place="projects" aria-labelledby="t-projects">
  <div class="note" data-caps>
    <div class="cap on" data-cap=""><h2 id="t-projects" tabindex="-1">Projects</h2><p>Each tower holds one project. Open one to look inside.</p></div>
    ${projects.map((p) => `<div class="cap" data-cap="${p.id}" aria-hidden="true"><b>${esc(p.title)}</b><p>${esc(p.line)}</p></div>`).join('')}
  </div>
  <ul class="towers">${projects.map((p) => `<li><a href="#${p.id}"><b>${esc(p.title)}</b><span>${esc(p.when)}</span></a></li>`).join('')}</ul>
</section>
${projects
  .map(
    (p, i) => `
<section id="${p.id}" class="place side tall" data-place="${p.id}" aria-labelledby="t-${p.id}">
  <div class="words project">
    <p class="when">${esc(p.when)}</p><h2 id="t-${p.id}" tabindex="-1">${esc(p.title)}</h2><p class="line">${esc(p.line)}</p>
    <ul>${p.points.map((q) => `<li>${esc(q)}</li>`).join('')}</ul>
    <p class="tools"><b>Tools</b>${esc(p.tools.join(', '))}</p>
    <p class="links">${p.links.map((l) => `<a class="link" href="${l.href}"${out(l.href)}>${esc(l.text)}</a>`).join('')}<a class="link quiet" href="#${projects[(i + 1) % projects.length]!.id}">Next: ${esc(projects[(i + 1) % projects.length]!.title)}</a></p>
  </div>
</section>`,
  )
  .join('')}`;

const arrow = (way: 'back' | 'on', label: string) =>
  `<button type="button" class="turn turn-${way}" data-turn="${way === 'on' ? 1 : -1}" aria-label="${label}"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><path d="${way === 'on' ? 'M9 4.5 16.5 12 9 19.5' : 'M15 4.5 7.5 12 15 19.5'}"/></svg></button>`;
const blog = `
<section id="blog" class="place" data-place="blog" aria-labelledby="t-blog">
  <button type="button" class="wall" tabindex="-1" aria-hidden="true"></button>
  ${arrow('back', 'Previous article')}${arrow('on', 'Next article')}
  <div class="note tales" data-tales>
    <div class="cap on" data-tale="0"><h2 id="t-blog" tabindex="-1">Blog</h2><p>${esc(blogLine)} Use the arrows to move between them.</p></div>
    ${posts.map((p, i) => `<div class="cap" data-tale="${i + 1}"><p class="when">${esc(p.date)}</p><h3>${esc(p.title)}</h3><p><a class="link" href="#article-${i + 1}">View full research</a></p></div>`).join('')}
  </div>
</section>
<section id="post" class="place screen" data-place="post" aria-label="Article">
  ${posts
    .map(
      (p, i) => `
  <article class="screen-in post" id="article-${i + 1}" data-post="${i + 1}" aria-labelledby="t-article-${i + 1}">
    <div class="post-words">
      <p class="when">${esc(p.topic)}<span>${esc(p.date)}</span></p>
      <h2 id="t-article-${i + 1}" tabindex="-1">${esc(p.title)}</h2>
      <p class="job-sum">${esc(p.line)}</p>
      <ul>${p.points.map((q) => `<li>${esc(q)}</li>`).join('')}</ul>
      <p class="links"><a class="link" href="${p.href}"${out(p.href)}>Read the full article on Medium</a><a class="link quiet" href="#article-${((i + 1) % posts.length) + 1}">Next: ${esc(posts[(i + 1) % posts.length]!.title.split(':')[0]!)}</a></p>
    </div>
    <div class="post-photo" role="presentation" style="background-image:url(./media/img/post-${p.picture}.webp);background-position:${p.at}"></div>
  </article>`,
    )
    .join('')}
</section>`;

/** The conversation with JAGI. The script fills the log; without scripts the contact page does its job. */
const ask = `
<section id="ask" class="place" data-place="ask" aria-labelledby="t-ask">
  <div class="talk">
    <h2 id="t-ask" tabindex="-1">Ask JAGI</h2>
    <div class="log" tabindex="0" role="region" aria-label="Conversation"></div>
    <form class="ask-form" autocomplete="off">
      <label for="ask-q">Your question about Annan</label>
      <div><input id="ask-q" name="q" type="text" maxlength="12000" enterkeyhint="send" autocapitalize="sentences" spellcheck="true" placeholder="Ask a question or paste a job ad"><button type="submit" aria-label="Ask"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><path d="M12 19.5V5M5.5 11.5 12 5l6.5 6.5"/></svg></button></div>
      <p>No AI model. Nothing you type leaves this page.</p>
    </form>
  </div>
</section>`;

export const page = `${header}
<main id="read">
${home}${about}${work}${education}${drawers}${letter}
${hall}
${blog}
${ask}
</main>
${plan}
<dialog class="viewer" aria-labelledby="viewer-t"><form method="dialog"><button class="viewer-x">Close</button></form><img alt=""><div><h2 id="viewer-t"></h2><p></p></div></dialog>
<p class="said" aria-live="polite"></p>`;

export const facts = {
  name,
  role,
  person: JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Person',
    name,
    jobTitle: 'Software Engineer',
    url: 'https://sudo-annan.github.io/',
    email: 'mailto:annankandlur@gmail.com',
    address: { '@type': 'PostalAddress', addressLocality: 'Leeds', addressCountry: 'GB' },
    alumniOf: ['University of York', 'Ramaiah Institute of Technology'],
    sameAs: contact.filter((c) => c.href?.startsWith('http')).map((c) => c.href),
  }),
};
