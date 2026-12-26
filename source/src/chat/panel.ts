/** The conversation beside JAGI: what was asked, what it said, and the line to type on. */
import { hello, starters, stay } from '../content/jagi/lines.ts';
import { calm } from '../scene/stage.ts';
import { Conversation, type Reply } from './engine.ts';

export interface Ears {
  /** JAGI thinks, then answers. */
  think: (on: boolean) => void;
  speak: (kind: string, seconds: number) => void;
  read: (on: boolean) => void;
  /** The visitor said yes to the contact page. */
  lead: () => void;
  say: (text: string) => void;
}
const wait = (ms: number) => new Promise<void>((f) => setTimeout(f, calm() ? Math.min(ms, 40) : ms));

export class Panel {
  private talk = new Conversation();
  private log: HTMLElement;
  private form: HTMLFormElement;
  private input: HTMLInputElement;
  private turn = 0;

  constructor(
    root: HTMLElement,
    private ears: Ears,
  ) {
    this.log = root.querySelector('.log')!;
    this.form = root.querySelector('form')!;
    this.input = root.querySelector('input')!;
    this.form.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = this.input.value.trim();
      this.input.value = '';
      this.ears.read(false);
      if (q) void this.ask(q);
      else this.input.focus();
    });
    // a pasted job description has line breaks, and a one-line box would glue the words together
    this.input.addEventListener('paste', (e) => {
      const t = e.clipboardData?.getData('text') ?? '';
      if (!/[\r\n]/.test(t)) return;
      e.preventDefault();
      const { selectionStart: a, selectionEnd: b } = this.input;
      this.input.setRangeText(t.replace(/\s*[\r\n]+\s*/g, '. ').slice(0, 12000), a ?? 0, b ?? 0, 'end');
      this.input.dispatchEvent(new Event('input'));
    });
    this.input.addEventListener('input', () => this.ears.read(this.input.value.length > 0));
    this.input.addEventListener('blur', () => this.ears.read(false));
  }
  /** The first words, once per visit. */
  greet(): void {
    if (this.log.childElementCount) return;
    void this.answer({ say: hello, kind: 'chat', next: starters }, ++this.turn);
  }
  focus(): void {
    // on a phone the keyboard would cover JAGI before anyone has read a word
    if (matchMedia('(hover: hover)').matches) this.input.focus({ preventScroll: true });
  }
  /** One line from JAGI that expects no reply. */
  tell(text: string): void {
    this.turn++;
    this.log.querySelectorAll('.after').forEach((x) => x.remove());
    this.log.querySelectorAll('.line').forEach((x) => x.classList.add('past'));
    this.line('reply', text);
    this.ears.say(text);
  }
  async ask(q: string): Promise<void> {
    const mine = ++this.turn;
    this.log.querySelectorAll('.after').forEach((x) => x.remove());
    this.log.querySelectorAll('.line').forEach((x) => x.classList.add('past'));
    this.line('you', q.length > 180 ? `${q.slice(0, 170).replace(/\s+\S*$/, '')} …` : q);
    this.ears.think(true);
    const r = this.talk.reply(q);
    await wait(420 + Math.random() * 380);
    if (mine !== this.turn) return;
    if (r.kind === 'go') return this.ears.lead();
    await this.answer(r.kind === 'no' ? { ...r, say: stay, next: starters.slice(0, 3) } : r, mine);
  }
  private line(who: 'you' | 'reply', text: string): HTMLElement {
    const p = document.createElement('p');
    p.className = `line ${who}`;
    if (who === 'you' || text.length < 20) p.textContent = text;
    this.log.append(p);
    this.down();
    return p;
  }
  /** Follows the conversation down, but keeps the first line of a long reply in view. */
  private down(reply?: HTMLElement): void {
    const end = this.log.scrollHeight - this.log.clientHeight,
      top = reply
        ? reply.getBoundingClientRect().top - this.log.getBoundingClientRect().top + this.log.scrollTop - 34
        : end;
    this.log.scrollTo({ top: Math.min(end, top), behavior: calm() ? 'auto' : 'smooth' });
  }
  private async answer(r: Reply, mine: number): Promise<void> {
    const p = this.line('reply', r.say);
    p.textContent = '';
    const list = r.say.split(' ');
    this.ears.say(r.say);
    this.ears.speak(r.kind, list.length * 0.036 + 0.35);
    if (calm()) p.textContent = r.say;
    else {
      // every word is laid out from the start, so the lines do not jump while it speaks
      const spans = list.map((w) => {
        const s = document.createElement('span');
        s.textContent = w;
        p.append(s, ' ');
        return s;
      });
      this.down(p);
      const t0 = performance.now();
      for (let shown = 0; shown < spans.length;) {
        const due = Math.min(spans.length, 1 + Math.floor((performance.now() - t0) / 34));
        for (; shown < due; shown++) spans[shown]!.className = 'said-it';
        await wait(34);
        if (mine !== this.turn) {
          p.textContent = r.say;
          return;
        }
      }
    }
    const after = document.createElement('div');
    after.className = 'after';
    if (r.kind === 'unsure' || r.kind === 'offer') {
      const yes = this.button('Yes, take me there', 'yes', () => this.ears.lead()),
        no = this.button('No, thanks', 'quiet', () => void this.ask('No, thanks'));
      const row = document.createElement('p');
      row.className = 'choice';
      row.append(yes, no);
      after.append(row);
    } else {
      if (r.go) {
        const a = document.createElement('a');
        a.className = 'link';
        a.href = r.go.href;
        a.textContent = r.go.text;
        if (/^https?:/.test(r.go.href)) {
          a.target = '_blank';
          a.rel = 'noopener';
        }
        const row = document.createElement('p');
        row.append(a);
        after.append(row);
      }
      if (r.next?.length) {
        const ul = document.createElement('ul');
        ul.className = 'next';
        for (const q of r.next) {
          const li = document.createElement('li');
          li.append(this.button(q, '', () => void this.ask(q)));
          ul.append(li);
        }
        after.append(ul);
      }
    }
    if (after.childElementCount) this.log.append(after);
    this.down(p);
  }
  private button(text: string, kind: string, f: () => void): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = kind;
    b.textContent = text;
    b.addEventListener('click', f);
    return b;
  }
}
