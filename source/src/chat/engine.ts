/**
 * How JAGI finds something to say. There is no model and no server: it compares words, here in the page.
 *
 * 1. Private topics always go to Annan.
 * 2. A question close to one of the examples in content/jagi/answers.ts gets that answer.
 * 3. A question about a job or a project gets the fact that fits it best. "It", "there" and "more" point back to it.
 * 4. A question that asks for an opinion gets one, followed by things Annan has really done (content/jagi/opinions.ts).
 * 5. A tool gets the places where he used it. A tool he has not used gets an honest no, and the closest thing.
 * 6. A pasted job description is compared with his record.
 * 7. A question with an important word that JAGI knows nothing about is never guessed at. It goes to Annan.
 */
import { answers, type Answer } from '../content/jagi/answers.ts';
import { offer, only, partly, reach, spent, unsure, unsureAgain } from '../content/jagi/lines.ts';
import {
  pitch,
  proofs,
  reasons,
  roles,
  seeForYourself,
  views,
  type Role,
  type View,
} from '../content/jagi/opinions.ts';
import { hand_over } from '../content/jagi/private.ts';
import { subjects, type Subject } from '../content/jagi/subjects.ts';
import { missing, tools } from '../content/jagi/tools.ts';
import { real } from './real-words.ts';

export interface Reply {
  say: string;
  kind: 'answer' | 'unsure' | 'chat' | 'offer' | 'go' | 'no';
  go?: { text: string; href: string } | undefined;
  next?: string[] | undefined;
}

const SAME: Record<string, string> = Object.fromEntries(
  Object.entries({
    work: 'job jobs career employment employed working worked works occupation profession professional position positions role roles',
    company: 'companies employer employers firm firms organisation organization',
    study:
      'studies studied studying education educated university uni college school degree degrees qualification qualifications academic academics course',
    skill: 'skills technology technologies tech stack abilities ability expertise',
    tool: 'tools software framework frameworks library libraries',
    language: 'languages',
    project: 'projects build builds built made make making created create portfolio',
    security: 'cybersecurity cyber secure infosec appsec',
    test: 'testing tests tested tester pentest pentesting pentester penetration hack hacking hacker',
    write:
      'writes writing written blog blogs blogging article articles post posts medium published publish publications',
    contact: 'reach email emails mail touch message contacting',
    code: 'github repo repos repository repositories source',
    live: 'lives living based located location city country',
    award: 'awards prize prizes won win achievements achievement accomplishments recognition honours honors',
    certificate: 'certificates certification certifications certified',
    thesis: 'dissertation research',
    masters: 'msc master postgraduate',
    bachelors: 'bsc bachelor undergraduate engineering btech',
    lead: 'led leadership managed manage mentor mentored mentoring',
    front: 'frontend ui interface websites website',
    back: 'backend apis api server',
    cloud: 'devops infrastructure serverless',
    learning: 'ml ai',
    now: 'lately recently currently current today nowadays moment presently latest these days',
    show: 'see look view display open visit',
    tell: 'describe explain introduce summary summarise summarize overview',
    know: 'knows familiar',
    use: 'used uses using',
    year: 'years long',
    when: 'date dates finished period',
    start: 'started starting',
    thanks: 'thank thx ty cheers',
    hello: 'hi hey hiya greetings yo',
    bye: 'goodbye',
    robot: 'robots bot chatbot',
    him: 'he his annan mohammed annans mohammeds she her hers',
    you: 'your yours yourself u',
  }).flatMap(([k, v]) => v.split(' ').map((w) => [w, k])),
);
/** Words that carry little or nothing. Everything else counts. */
const LIGHT: Record<string, number> = {};
for (const w of 'a an the is are was were be been am do does did done has have had can could would should will may might please to of in on at for with and or but so any some i me my we our us it its this that there here about more just really also ever kindly s t re ve ll d if as by from into out up get got give want like tell show let who whom whose doing guy person man called today please before again address yet already still so far jagi wonder wondering curious question questions ask asking maybe perhaps actually honestly exactly briefly quickly short quick simple main big overall general generally real truly well ever always believe say saying said'.split(
  ' ',
))
  LIGHT[w] = 0.12;
for (const w of 'what which how where when why him'.split(' ')) LIGHT[w] = 0.3;

const plain = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’']/g, '')
    .replace(/\bright now\b/g, 'now')
    .replace(/\b(anan|anann|annaan|annen)\b/g, 'annan')
    .replace(/\b(mohamed|mohammad|muhammad|muhammed|mohamad)\b/g, 'mohammed')
    .replace(/\bpays? attention\b/g, 'attention')
    .replace(/\b(what|who|where|when|how|he|it|that)s\b/g, '$1 is')
    .replace(/c\+\+/g, 'cplusplus')
    .replace(/c#/g, 'csharp')
    .replace(/\.(js|one|net)\b/g, ' $1')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
const base = (w: string) => SAME[w] ?? w;
const words = (s: string) => (plain(s) ? plain(s).split(' ') : []);

/** How many letters apart two words are, up to 2. Swapped neighbours count once. */
export function apart(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 3;
  let p2: number[] = [],
    p1 = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const c = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min(p1[j]! + 1, row[j - 1]! + 1, p1[j - 1]! + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j]!, p2[j - 2]! + 1);
    }
    p2 = p1;
    p1 = row;
  }
  return p1[b.length]!;
}

// ---------------------------------------------------------------- what the site knows
const asks = answers.flatMap((a) => a.asks.map((q) => ({ a, w: [...new Set(words(q).map(base))] })));
const seen = new Map<string, number>();
for (const q of asks) for (const w of q.w) seen.set(w, (seen.get(w) ?? 0) + 1);
const weight = (w: string) => LIGHT[w] ?? (seen.has(w) ? 0.75 + 0.5 / Math.sqrt(seen.get(w)!) : 1.5);
const names = [
  ...subjects.flatMap((s) => s.names),
  ...tools.flatMap((t) => t.names),
  ...missing.flatMap((m) => Object.keys(m.names)),
  ...[...views, ...roles].flatMap((v) => v.words),
  ...subjects.flatMap((s) => (s.more ?? []).map((m) => m.on)),
].flatMap((n) => plain(n).split(' '));
/** Every word that means something here, so that small typing mistakes can be put right. */
const known = new Set([
  ...seen.keys(),
  ...Object.keys(SAME),
  ...Object.values(SAME),
  ...Object.keys(LIGHT),
  ...names,
  ...hand_over,
]);
export function mend(w: string): string {
  if (known.has(w) || real.has(w) || w.length < 5 || /\d/.test(w)) return w;
  let best = w,
    d = w.length >= 8 ? 2.5 : 1.5;
  for (const k of known) {
    if (k.length < 5 || k[0] !== w[0]) continue;
    const n = apart(w, k) + (k.length < w.length ? 0.1 : 0);
    if (n < d) {
      d = n;
      best = k;
    }
  }
  return best;
}

const ASPECT: Record<'tools' | 'when' | 'where' | 'security' | 'code', string[]> = {
  tools: ['tool', 'use', 'language', 'write', 'skill'],
  when: ['when', 'year', 'start'],
  where: ['where', 'live'],
  security: ['security', 'test', 'vulnerabilities'],
  code: ['code'],
};
/** Words that fit a question about any job or project. */
const FITS = new Set(
  'work company project write show tell know use him experience responsibilities responsible duties intern internship engineer engineering developer time part main thing things exactly detail details information info story other robot dashboard app application system know learn learned learnt happened happen achieve achieved now think thought'.split(
    ' ',
  ),
);
/** Words around a tool that still make it a question about the tool. */
const ABLE = new Set(
  'skill tool language where code year project good security test strong expert experienced proficient fluent comfortable knowledge advanced beginner confident ability level hands both bad weak terrible poor'.split(
    ' ',
  ),
);
/** How a tool is written when JAGI lists it back. */
const TITLE: Record<string, string> = {
  js: 'JavaScript',
  javascript: 'JavaScript',
  typescript: 'TypeScript',
  ts: 'TypeScript',
  fastapi: 'FastAPI',
  'fast api': 'FastAPI',
  nodejs: 'Node.js',
  node: 'Node.js',
  'node js': 'Node.js',
  threejs: 'Three.js',
  'three js': 'Three.js',
  html: 'HTML',
  css: 'CSS',
  sql: 'SQL',
  nosql: 'NoSQL databases',
  postgresql: 'PostgreSQL',
  postgres: 'PostgreSQL',
  mysql: 'MySQL',
  mongodb: 'MongoDB',
  mongo: 'MongoDB',
  rds: 'Amazon RDS',
  rabbitmq: 'RabbitMQ',
  aws: 'AWS',
  'amazon web services': 'AWS',
  lambda: 'AWS Lambda',
  fargate: 'AWS Fargate',
  eks: 'Amazon EKS',
  ec2: 'Amazon EC2',
  s3: 'Amazon S3',
  iam: 'AWS IAM',
  waf: 'AWS WAF',
  'api gateway': 'API Gateway',
  azure: 'Azure DevOps',
  'azure devops': 'Azure DevOps',
  gcp: 'Google Cloud',
  'google cloud': 'Google Cloud',
  k8s: 'Kubernetes',
  'infrastructure as code': 'Terraform',
  'github actions': 'GitHub Actions',
  'ci cd': 'CI/CD pipelines',
  cicd: 'CI/CD pipelines',
  pipelines: 'delivery pipelines',
  cloudwatch: 'CloudWatch',
  cloudtrail: 'CloudTrail',
  elk: 'the ELK stack',
  burp: 'Burp Suite',
  burpsuite: 'Burp Suite',
  'burp suite': 'Burp Suite',
  zap: 'OWASP ZAP',
  'owasp zap': 'OWASP ZAP',
  owasp: 'OWASP tools',
  'owasp top 10': 'the OWASP Top 10',
  'owasp top ten': 'the OWASP Top 10',
  'secure coding': 'secure code review',
  'secure code review': 'secure code review',
  sonarqube: 'SonarQube',
  sast: 'SAST (SonarQube)',
  dast: 'DAST (OWASP ZAP)',
  'static analysis': 'static analysis',
  'dependency scanning': 'dependency scanning',
  siem: 'a SIEM (Wazuh)',
  fail2ban: 'Fail2Ban',
  wpscan: 'WPScan',
  mitre: 'MITRE ATT&CK',
  'mitre attack': 'MITRE ATT&CK',
  'mitre att ck': 'MITRE ATT&CK',
  'mitre att and ck': 'MITRE ATT&CK',
  'att ck': 'MITRE ATT&CK',
  'active directory': 'Active Directory',
  'windows server': 'Windows Server',
  pytorch: 'PyTorch',
  biobert: 'BioBERT',
  bert: 'BioBERT',
  tensorflow: 'TensorFlow',
  numpy: 'NumPy',
  pandas: 'pandas',
  scipy: 'SciPy',
  opencv: 'OpenCV',
  'computer vision': 'computer vision',
  'threat modelling': 'threat modelling',
  'threat modeling': 'threat modelling',
  'threat models': 'threat modelling',
  'threat model': 'threat modelling',
  stride: 'STRIDE',
  pytest: 'pytest',
  'unit testing': 'unit testing',
  auth0: 'Auth0',
  oauth: 'OAuth',
  git: 'Git',
  'version control': 'Git',
  containers: 'containers',
  database: 'databases',
  databases: 'databases',
  cplusplus: 'C++',
  logging: 'central logging',
  'ruby on rails': 'Rails',
  reactjs: 'React',
  '3d': '3D on the web',
  'packet capture': 'packet capture',
  'message queues': 'message queues',
  'message queue': 'message queues',
  'domain controller': 'Windows domains',
  'kali linux': 'Kali Linux',
  kali: 'Kali Linux',
};
/** Words that point or count, and say nothing about the subject itself. */
const PLAIN = new Set('they them their theirs much many long often big then when where'.split(' '));
const YES =
  /^(y|yes|yeah|yep|yup|sure|ok|okay|please|yes please|sure thing|of course|definitely|absolutely|go ahead|take me( there)?|lets go|why not|do it|show me)$/;
const NO = /^(n|no|nope|nah|not now|no thanks|no thank you|not really|maybe later|later|cancel|stop)$/;

function find(list: string[], text: string[]): { at: number; len: number } | undefined {
  let hit: { at: number; len: number } | undefined;
  for (const n of list) {
    const w = n.split(' ');
    for (let i = 0; i + w.length <= text.length; i++)
      if (w.every((x, k) => text[i + k] === x) && (!hit || w.length > hit.len)) hit = { at: i, len: w.length };
  }
  return hit;
}

/** Words that ask for an opinion about whether he would suit something. */
const FIT =
  /\b(fit|suit|suits|suited|suitable|right for|good for|good at|good as|any good|qualified|ready for|hire|hired|employ|make a|make an|be a|be an|become|role|position|candidate|job|need|needs|looking for|work as|handle|cut out|well in|do well|better at|prefer|prefers|expert|experienced|strong)\b/;
const ASKS =
  /^(so |and |but |well )?(is|was|would|could|can|should|will|do you|does he|how good|how well|how strong|how suitable|how suited|i need|we need|we want|i want|i am|we are|looking|need|what about|how about|good|any|why)\b/;
const MORE =
  /^(and |ok |okay |so |but )?(why|why is that|why do you say that|how so|really|are you sure|sure|says who|prove it|prove that|any proof|proof|evidence|what evidence|like what|such as|for example|example|an example|examples|give me (an|one|another|some) (example|examples|reason)|show me|go on|carry on|continue|more|tell me more|more please|what else|anything else|something else|another one|one more|convince me|convince me more|impress me|is that all|is that it|how do you know)( about (him|it|that|this|annan))?( please)?$/;
const AMOUNT = /\bhow (many|much|big|large|long|fast|often)\b/;
const list = (a: string[]) => (a.length < 2 ? (a[0] ?? '') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
const has = (flat: string, phrase: string) => ` ${flat} `.includes(` ${phrase} `);

/** Makes two or three facts read as one thought: "At Intech he led ... He also mentored ... there." */
function join(a: string[]): string {
  const [first = '', ...others] = a;
  let out = first;
  others.forEach((x, i) => {
    let t = x;
    const place = ['Intech', 'Nighthack Labs', 'York'].find(
      (n) => first.includes(n) && t.includes(`at ${n}`.replace('York', 'the University of York')),
    );
    if (place) t = t.replace(` at ${place}`, ' there');
    const start = /^At (Intech|Nighthack Labs) he /.exec(t);
    if (start && first.includes(start[1]!)) t = 'He ' + t.slice(start[0].length);
    if (/^He (has|is|was) /.test(t)) t = t.replace(/^He (has|is|was) /, 'He $1 also ');
    else if (/^He /.test(t)) t = t.replace(/^He /, 'He also ');
    else
      t = `${['On top of that, ', 'And '][i % 2]}${/^(At|As|For|In|When|His|One) /.test(t) ? t[0]!.toLowerCase() + t.slice(1) : t}`;
    out += ' ' + t;
  });
  return out;
}
/** "Is he an expert in ...?" and "how good is he at ...?" deserve more than a plain yes, and "is he bad at ...?" a no. */
function sized(say: string, flat: string, view?: string): string {
  if (view === 'weak') return say.replace(/^Yes[.,] /, 'Quite the opposite. ');
  if (/^how (good|well|strong|skilled|comfortable|proficient|fluent)\b/.test(flat))
    return say.replace(/^Yes[.,] /, 'Good enough to do it for a living. ');
  if (/\b(expert|advanced|proficient|fluent|strong|good|confident|great|master)\b/.test(flat))
    return say.replace(/^Yes[.,] /, 'I would back him on that. ');
  return say;
}

/** Where JAGI goes on when it is asked for more and more. */
const PITCH = ['worth', 'security', 'software', 'cloud', 'lead', 'smart', 'careful'];

/** The longest phrases first, so that "security engineer" wins over "engineer". */
const phrases = <T extends View>(from: T[]) =>
  from.flatMap((v) => v.words.map((w) => ({ v, w: plain(w) }))).sort((a, b) => b.w.length - a.w.length);
const viewWords = phrases(views),
  roleWords = phrases(roles);
const noTools = missing.flatMap((m) =>
  Object.entries(m.names).map(([w, name]) => ({ w: plain(w), name, near: m.near })),
);

export class Conversation {
  private about: Subject | undefined;
  private last: Reply | undefined;
  /** The opinion JAGI gave last, so that "why?" gets another reason. */
  private view: View | undefined;
  private given = new Set<string>();
  private told = new Map<string, number>();
  private good = 0;
  private stuck = 0;

  /** True while a yes or a no would answer the last thing JAGI said. */
  get asked(): boolean {
    return this.last?.kind === 'unsure' || this.last?.kind === 'offer';
  }
  reply(question: string): Reply {
    const r = this.several(question);
    this.stuck = r.kind === 'unsure' ? this.stuck + 1 : 0;
    if (r.say === unsure && this.stuck > 1) r.say = unsureAgain;
    if (r.kind === 'answer' && ++this.good >= 5 && this.good % 4 === 1) r.next = [...(r.next ?? []).slice(0, 2), reach];
    this.last = r;
    return r;
  }
  /** People often ask two things at once, or say hello first. */
  private several(question: string): Reply {
    const q = question.replace(/\s+/g, ' ').trim();
    if (this.isBrief(q)) return this.match(q);
    const parts = q
      .slice(0, 400)
      .split(/(?<=[?!.;])\s+/)
      .filter((x) => plain(x));
    if (parts.length < 2) return this.think(q);
    const before = this.last,
      said: Reply[] = [];
    for (const p of parts.slice(0, 3)) {
      this.last = before;
      said.push(this.think(p));
    }
    const real = said.filter((r) => r.kind !== 'chat');
    if (!real.length) return said.at(-1)!;
    if (real.length === 1) return real[0]!;
    const known = real.filter((r) => r.kind === 'answer' || r.kind === 'offer').slice(0, 2);
    if (!known.length || real.some((r) => r.kind === 'go' || r.kind === 'no')) return this.think(q);
    const same = known.length === 2 && known[0]!.say === known[1]!.say,
      say = (same ? known.slice(0, 1) : known).map((r) => r.say.replace(offer, '').trim()).join(' ');
    if (real.some((r) => r.kind === 'unsure'))
      return { say: `${say} The rest is a question for Annan. ${offer}`, kind: 'offer' };
    if (known.some((r) => r.kind === 'offer')) return { say: `${say} ${offer}`, kind: 'offer' };
    return { say, kind: 'answer', go: known.at(-1)!.go, next: known.at(-1)!.next };
  }
  private no(): Reply {
    return { say: unsure, kind: 'unsure' };
  }
  private think(question: string): Reply {
    let text = words(question.slice(0, 300)).map(mend);
    if (text.length > 2 && text.includes('jagi')) text = text.filter((x) => x !== 'jagi');
    if (text.length > 3 && /^(hi|hey|hello|ok|okay|so|well|please|thanks)$/.test(text[0]!)) text = text.slice(1);
    const flat = text.join(' ');
    if (!text.length) return { say: 'Type a question about Annan and I will do my best.', kind: 'chat' };
    if (this.asked) {
      if (YES.test(flat)) return { say: '', kind: 'go' };
      if (NO.test(flat)) return { say: '', kind: 'no' };
    }
    const w = [...new Set(text.map(base))];
    // "how much is he worth" is about money, and "would you rate him" is not
    const money =
      /\bhow much\b.*\b(worth|cost|costs|charge|charges|earn|earns|make|makes|want|wants|ask|asks|expect)\b|\bnet worth\b/;
    if (
      money.test(flat) ||
      (text.some((x) => hand_over.includes(x)) && !text.includes('email') && !/\brate (him|annan)\b/.test(flat))
    )
      return this.no();

    // ---- the question is one of the examples, nearly word for word
    // ... but while a job or project is being talked about, "what did he find?" is about that
    const known = this.still(text, flat, w),
      sure = this.best(w, known ? 0.985 : 0.93),
      first = this.opinion(flat, false);
    if (sure && !(first && first.len >= 3)) return sure;
    if (known) return known;
    if (MORE.test(flat)) return this.further(flat);
    if (/\b(two|three|four|five|2|3|4|5|some|few|good|main|top)\b.*\breasons\b|\breasons (to|why)\b/.test(flat))
      return this.why();
    if (
      /\b(one|a|single) (sentence|line)\b|\belevator pitch\b|^(pitch|sell)( him| annan| me)?( on)?( him| annan| to me)?( to me)?$|\bsum (him|annan) up\b|\bin short\b|\bin a nutshell\b|\btl dr\b/.test(
        flat,
      )
    ) {
      this.view = views[0];
      return { say: `${pitch} ${seeForYourself} ${offer}`, kind: 'offer' };
    }

    // ---- a job, a project or the robot by name
    let subject: Subject | undefined, spot: { at: number; len: number } | undefined;
    for (const s of subjects) {
      const h = find(s.names, text);
      if (h && (!spot || h.len > spot.len)) {
        spot = h;
        subject = s;
      }
    }
    const rest = spot ? text.filter((_, i) => i < spot!.at || i >= spot!.at + spot!.len) : text,
      restB = rest.map(base),
      spoken = this.opinion(flat, !!subject);
    // "malware analyst" is a role, although "malware" is also a project
    if (spoken?.role && subject && spoken.len > spot!.len) {
      subject = undefined;
    }
    const found = this.toolsIn(subject ? rest : text),
      aspect = (Object.keys(ASPECT) as Array<keyof typeof ASPECT>).find((k) =>
        ASPECT[k].some((x) => restB.includes(x)),
      );
    if (subject) {
      const own = [subject.about, subject.tools, subject.security, subject.when, subject.where].join(' '),
        all = own + ' ' + (subject.more ?? []).map((m) => m.say).join(' ');
      if (found.length) {
        const deep = this.deeper(subject, rest, flat);
        if (deep) return deep;
        const n = found.flatMap((t) => t.names).find((x) => has(plain(all), x));
        return n && subject.tools && has(plain(subject.tools), n)
          ? this.tell(subject, 'Yes. ' + subject.tools)
          : this.beyond(subject);
      }
      const deep = this.deeper(subject, rest, flat);
      const of = new Set(words(own).map(base)),
        strange = restB.filter(
          (x) => !(x in LIGHT) && !FITS.has(x) && !of.has(x) && !Object.values(ASPECT).some((l) => l.includes(x)),
        );
      // a plain "when", "where" or "which tools" has its own line
      if (aspect && !strange.length && aspect !== 'security' && (aspect !== 'tools' || !deep))
        return this.side(subject, aspect);
      if (deep) return deep;
      // "Raspberry Pi" is also part of other questions, and one strange word is reason enough not to guess
      if (strange.length) return this.best(w, 0.8) ?? (spoken ? spoken.reply() : this.beyond(subject));
      if (AMOUNT.test(flat)) return this.beyond(subject);
      return this.side(subject, aspect);
    }

    // ---- a tool by name, or several
    const lacks = noTools.filter((t) => has(flat, t.w));
    if (found.length && !(spoken?.role && spoken.len > Math.max(...found.map((t) => t.len)))) {
      const left = text.filter((x) => !found.some((t) => t.names.some((n) => n.split(' ').includes(x)))).map(base),
        odd = left.filter(
          (x) => !(x in LIGHT) && !FITS.has(x) && !ABLE.has(x) && !lacks.some((l) => l.w.split(' ').includes(x)),
        );
      if (!odd.length) {
        this.about = undefined;
        this.view = undefined;
        const [a, b] = found,
          also = lacks.length
            ? ` I have no ${list([...new Set(lacks.map((l) => l.name))])} on his record, so ask him about that.`
            : '';
        return {
          say:
            join([
              sized(a!.say, flat, spoken?.view),
              ...(b ? [b.say.replace(/^Yes[.,] (in )?/, (_, x) => (x ? 'In ' : ''))] : []),
            ]) + also,
          kind: 'answer',
          go: { text: 'Open the skills drawers', href: '#skills' },
        };
      }
    }
    if (lacks.length) {
      this.about = undefined;
      const l = lacks.sort((a, b) => b.w.length - a.w.length)[0]!;
      return {
        say: `I have no ${list([...new Set(lacks.map((x) => x.name))])} on his record, and I will not make it up. ${l.near} Ask him where he stands with it. ${offer}`,
        kind: 'offer',
      };
    }

    if (/^(show me|take me there|open it|go there|show it|lets see it|show me that)$/.test(flat) && this.last?.go)
      return { ...this.last, say: 'Here it is.', kind: 'answer' };
    // a detail of a job or project, without its name: "what went wrong with the camera?"
    const loose = subjects
      .map((s) => ({ s, f: this.fits(s, text, flat) }))
      .filter((x) => x.f && x.f.hits >= (spoken ? 3 : 2) && x.f.hits > x.f.missed)
      .sort((a, b) => b.f!.hits - b.f!.missed - a.f!.hits + a.f!.missed)[0];
    const plainly = this.best(w);
    if (loose) return this.fact(loose.s, loose.f!.say);
    if (spoken) return spoken.reply();
    if (plainly) return plainly;
    // "is he ...?" with a word JAGI does not know: it answers for his work and leaves the rest to him
    if (
      /^(is|was) (he|annan|mohammed|mohammed annan) (really |very |too |so |that )?(a |an |the )?[a-z]+( (person|guy|man|engineer|developer|employee|worker|colleague|candidate|human))?$/.test(
        flat,
      )
    )
      return { say: only, kind: 'unsure' };
    return this.no();
  }

  // ---------------------------------------------------------------- opinions
  /** Finds out whether the question asks what JAGI thinks, and of what. The reply is only made when it is used. */
  private opinion(
    said: string,
    named: boolean,
  ): { len: number; role: boolean; view?: string; reply: () => Reply } | undefined {
    // work he has not done, although both words are here
    if (/\b(ai|llm|genai) (security|safety|red teaming)\b/.test(said)) return undefined;
    const flat = said.replace(/\b(mohammed annan|annan|mohammed)\b/g, 'him'),
      open = ASKS.test(flat),
      role = open || FIT.test(flat) ? roleWords.filter((r) => has(flat, r.w)) : [],
      view = viewWords.find((v) => has(flat, v.w));
    if (role.length && (FIT.test(flat) || /^(is|would|could|can|will|what about|how about) /.test(flat))) {
      const one = role[0]!,
        two = role.find(
          (r) =>
            r.v !== one.v &&
            !has(one.w, r.w) &&
            !has(flat.replace(one.w, ' | '), one.w) &&
            has(flat.replace(one.w, ' | '), r.w),
        ),
        hire = view?.v.offer === true || /\b(hire|need|looking for|we are|role|position|candidate)\b/.test(flat);
      return {
        len: one.w.split(' ').length,
        role: true,
        reply: () => this.suits(two ? [one.v, two.v] : [one.v], hire, flat),
      };
    }
    if (!view || (named && view.v.id !== 'weak')) return undefined;
    // one everyday word is not enough on its own: "what is the worst road in London?" is not about him
    const his = /\b(he|his|him|annan|annans|you|mohammed)\b/.test(flat);
    if (!his && !(flat.split(' ').length <= 5)) return undefined;
    return { len: view.w.split(' ').length, role: false, view: view.v.id, reply: () => this.feel(view.v, flat) };
  }
  private say(v: View, flat: string): string {
    const n = this.told.get(v.id) ?? 0;
    this.told.set(v.id, n + 1);
    const t = v.think[n % v.think.length]!;
    // "yes" only answers a yes-or-no question
    if (
      /^(so |and |but |well )?(is|was|are|does|do|did|can|could|would|will|should|has|have|any|we|i|looking|need) /.test(
        flat,
      )
    )
      return t;
    const u = t.replace(/^(Yes, comfortably|Yes|I think so|I would say so|Very)[.,] (and )?/, '');
    return u[0]!.toUpperCase() + u.slice(1);
  }
  /** The best things to say in favour of an opinion that have not been said yet. */
  private back(ids: string[], most = 2): string[] {
    const out: string[] = [];
    let size = 0;
    for (const id of ids) {
      const own = proofs
        .map((p, i) => ({ p, at: p.shows.indexOf(id) * 100 + i }))
        .filter((x) => x.p.shows.includes(id) && !this.given.has(x.p.id))
        .sort((a, b) => a.at - b.at);
      for (const { p } of own.slice(0, ids.length > 1 ? 1 : most)) {
        if (out.length && size + p.say.length > 250) break;
        out.push(p.say);
        size += p.say.length;
        this.given.add(p.id);
      }
    }
    return [join(out)].filter(Boolean);
  }
  private done(what?: string): Reply {
    this.view = undefined;
    return {
      say: what ? spent(what) : `You have heard my best evidence on that. Annan can take it from here. ${offer}`,
      kind: 'offer',
    };
  }
  private feel(v: View, flat: string): Reply {
    this.about = undefined;
    if (v.id === 'weak') {
      const p = this.back(['honest'], 1);
      this.view = undefined;
      return {
        say: [
          this.say(v, flat),
          p.length ? `What I can tell you is that he does not hide things. ${p[0]}` : '',
          'For anything he would do better next time, ask him directly.',
          offer,
        ]
          .filter(Boolean)
          .join(' '),
        kind: 'offer',
      };
    }
    const p = this.back([v.id]);
    if (!p.length) return this.done();
    this.view = v;
    const say = [this.say(v, flat), ...p];
    if (v.offer) return { say: [...say, seeForYourself, offer].join(' '), kind: 'offer' };
    return {
      say: say.join(' '),
      kind: 'answer',
      next: ['Why?', 'Is Annan worth hiring?'].map((x) => (x === 'Why?' ? 'Give me another example' : x)),
    };
  }
  private suits(r: Role[], hire: boolean, flat: string): Reply {
    this.about = undefined;
    const p = this.back(r.map((x) => x.id));
    if (!p.length) return this.done();
    this.view = r[0];
    const first =
        r.length > 1
          ? / or /.test(flat)
            ? 'Both.'
            : `Yes, for both ${list(r.map((x) => x.name))}.`
          : this.say(r[0]!, flat),
      but = r.map((x) => x.but).filter(Boolean)[0],
      say = [first, ...p, ...(but ? [but] : [])];
    if (hire || but) return { say: [...say, ...(but ? [] : [seeForYourself]), offer].join(' '), kind: 'offer' };
    return { say: say.join(' '), kind: 'answer', next: ['Give me another example', 'How do I contact him?'] };
  }
  /** "Why?", "prove it", "tell me more". */
  private further(flat: string): Reply {
    if (this.about && !/convince|impress/.test(flat)) return this.next(this.about);
    const v =
      this.view ??
      [...views, ...roles]
        .filter((x) => PITCH.includes(x.id))
        .sort((a, b) => PITCH.indexOf(a.id) - PITCH.indexOf(b.id))
        .find((x) => proofs.some((p) => p.shows.includes(x.id) && !this.given.has(p.id)));
    if (!v) return this.done();
    this.about = undefined;
    this.view = v;
    const p = this.back([v.id], this.given.size ? 1 : 2);
    if (!p.length) return this.done();
    return { say: p.join(' '), kind: 'answer', next: ['Give me another example', reach] };
  }
  private why(): Reply {
    this.view = views[0];
    for (const id of reasons) this.given.add(id);
    const p = reasons.map((id) => proofs.find((x) => x.id === id)!.say.replace(/\.$/, ''));
    const low = (x: string) => (/^(At|He) /.test(x) ? x[0]!.toLowerCase() + x.slice(1) : x);
    return {
      say: `First, ${low(p[0]!)}. Second, ${low(p[1]!)}. Third, ${low(p[2]!)}. ${seeForYourself} ${offer}`,
      kind: 'offer',
    };
  }

  // ---------------------------------------------------------------- a job description
  private isBrief(q: string): boolean {
    const flat = plain(q);
    return (
      flat.length > 170 ||
      (/\b(job description|requirements|responsibilities|must have|nice to have|we are looking for|years of experience with|years experience with)\b/.test(
        flat,
      ) &&
        this.toolsIn(flat.split(' ')).length + noTools.filter((t) => has(flat, t.w)).length > 1)
    );
  }
  private match(q: string): Reply {
    const flat = plain(q.slice(0, 12000)),
      text = flat.split(' '),
      yes = this.toolsIn(text),
      no = [...new Map(noTools.filter((t) => has(flat, t.w)).map((t) => [t.name, t])).values()],
      role = [...new Set(roleWords.filter((r) => has(flat, r.w)).map((r) => r.v))].slice(0, 1);
    if (yes.length + no.length + role.length < 2)
      return q.includes('?')
        ? this.think(q)
        : {
            say: `I compared that with his record and found very little in common. He is strongest in Python, web products, AWS and security testing. ${offer}`,
            kind: 'offer',
          };
    this.about = undefined;
    const call = [...new Set(yes.map((t) => TITLE[t.hit] ?? t.hit[0]!.toUpperCase() + t.hit.slice(1)))],
      asked = Math.max(
        0,
        ...[...q.matchAll(/(\d{1,2})\s*\+?\s*(?:-\s*\d+\s*)?(?:years|yrs)/gi)]
          .map((m) => Number(m[1]))
          .filter((n) => n < 20),
      ),
      good = yes.length >= 3 && yes.length >= no.length * 2,
      fair = yes.length >= 2 && yes.length >= no.length,
      p = this.back([role[0]?.id ?? 'worth'], 1);
    this.view = role[0] ?? views[0];
    const say = [
      good
        ? 'I checked that against his record, and it looks like a good match.'
        : fair
          ? 'I checked that against his record, and there is a lot in common.'
          : 'I checked that against his record, and it is not his usual ground.',
      call.length ? `He has used ${list(call.slice(0, 9))}.` : '',
      ...p,
      asked > 3 ? `It asks for ${asked} years, and he has about three as a software engineer, plus an MSc.` : '',
      no.length ? `I have nothing on ${list(no.slice(0, 4).map((t) => t.name))}, so ask him about that.` : '',
      (good || fair) && role[0]?.but ? role[0].but : '',
      good || fair ? 'I would talk to him.' : 'He is strongest in Python, web products, AWS and security testing.',
      offer,
    ];
    return { say: say.filter(Boolean).join(' '), kind: 'offer' };
  }
  private toolsIn(text: string[]): Array<{ names: string[]; say: string; len: number; hit: string }> {
    // "Three.js" must not also count as "js"
    const spans = tools.map((t) => ({ t, h: find(t.names, text) })).filter((x) => x.h);
    return spans
      .filter(
        (x) => !spans.some((y) => y !== x && y.h!.len > x.h!.len && x.h!.at >= y.h!.at && x.h!.at < y.h!.at + y.h!.len),
      )
      .map((x) => ({ ...x.t, len: x.h!.len, hit: text.slice(x.h!.at, x.h!.at + x.h!.len).join(' ') }));
  }

  // ---------------------------------------------------------------- jobs and projects
  /** The deeper fact that shares the most words with the question, and how many words it leaves unexplained. */
  private fits(s: Subject, text: string[], flat: string): { say: string; hits: number; missed: number } | undefined {
    const how = AMOUNT.test(flat),
      name = s.names.join(' ').split(' '),
      ask = [...new Set(text)].filter(
        (x) =>
          x === 'why' || x === 'how' || (!(x in LIGHT) && !(base(x) in LIGHT) && !name.includes(x) && !PLAIN.has(x)),
      );
    let top: { say: string; hits: number; missed: number } | undefined;
    for (const m of s.more ?? []) {
      if (how && !m.count) continue;
      const on = m.on.split(' '),
        own = words(m.say);
      let hits = 0,
        direct = 0,
        missed = 0;
      for (const x of ask) {
        if (on.includes(x)) {
          direct++;
          hits += x === 'why' || x === 'how' ? 0.6 : 1;
        } else if (x === 'why' || x === 'how') continue;
        else if (!FITS.has(base(x)) && own.includes(x)) hits += 0.5;
        else if (!FITS.has(x) && !FITS.has(base(x)) && !ABLE.has(base(x))) missed++;
      }
      if (direct && (!top || hits > top.hits)) top = { say: m.say, hits, missed };
    }
    return top;
  }
  private deeper(s: Subject, text: string[], flat: string): Reply | undefined {
    const f = this.fits(s, text, flat);
    // "how" and "why" alone are too little, unless there is nothing else in the question
    return f && (f.hits >= 1 || !f.missed) && f.hits > f.missed ? this.fact(s, f.say) : undefined;
  }
  private fact(s: Subject, say: string): Reply {
    this.given.add(say);
    return this.tell(s, say, s.go);
  }
  /** "It", "there", "what did he find?": a question that carries on about the same job or project. */
  private still(text: string[], flat: string, w: string[]): Reply | undefined {
    const s = this.about;
    if (!s || text.length > 14 || MORE.test(flat)) return undefined;
    // another job, project or tool has been named
    if (subjects.some((o) => o !== s && find(o.names, text))) return undefined;
    const points = text.some((x) =>
        ['it', 'its', 'there', 'that', 'this', 'more', 'them', 'they', 'those', 'these'].includes(x),
      ),
      past = text.includes('did') || text.includes('was') || text.includes('were'),
      restB = text.map(base),
      aspect = (Object.keys(ASPECT) as Array<keyof typeof ASPECT>).find((k) =>
        ASPECT[k].some((x) => restB.includes(x)),
      ),
      f = this.fits(s, text, flat),
      deep = f && f.hits >= 1 && f.hits > f.missed ? f : undefined,
      only = !!aspect && restB.every((x) => x in LIGHT || ASPECT[aspect].includes(x) || FITS.has(x));
    if (
      !points &&
      !past &&
      !(only && !restB.includes('him')) &&
      !(deep && /^(how|why|what|which) /.test(flat) && !restB.includes('him'))
    )
      return undefined;
    if (only && aspect !== 'security' && !(deep && deep.hits > 1)) return this.side(s, aspect);
    if (deep) return this.fact(s, deep.say);
    if (!points) return undefined;
    if (this.toolsIn(text).length || this.opinion(flat, false)) return undefined;
    if (!restB.some((x) => !(x in LIGHT) && !seen.has(x) && !FITS.has(x))) {
      const g = aspect ? undefined : this.best(w, 0.8);
      return g ?? (AMOUNT.test(flat) ? this.beyond(s) : this.side(s, aspect));
    }
    return this.beyond(s);
  }
  private next(s: Subject): Reply {
    const m = (s.more ?? []).find((x) => !this.given.has(x.say));
    if (!m) return { say: spent(s.call), kind: 'offer' };
    this.given.add(m.say);
    return this.tell(s, m.say, s.go);
  }
  private beyond(s: Subject): Reply {
    // a question about an employer that JAGI cannot answer may be a delicate one, so it says no more than usual
    if (s.kind === 'job') return this.no();
    this.about = s;
    return { say: partly(s.call), kind: 'unsure' };
  }
  /** One side of a subject: when, where, with what. */
  private side(s: Subject, aspect: keyof typeof ASPECT | undefined): Reply {
    if (aspect === 'code') return s.code ? this.tell(s, s.code.say, s.code.go) : this.beyond(s);
    if (!aspect) return this.about === s && this.last?.say === s.about ? this.next(s) : this.tell(s, s.about, s.go);
    if (aspect === 'security' && !s.security) return this.tell(s, s.about, s.go);
    const t = s[aspect];
    return t ? this.tell(s, t, s.go) : this.beyond(s);
  }
  private tell(s: Subject, say: string, go?: { text: string; href: string }): Reply {
    this.about = s;
    this.view = undefined;
    const next = [
      s.more?.some((m) => m.say !== say && !this.given.has(m.say)) && 'Tell me more',
      s.tools && say !== s.tools && 'What tools did he use?',
      s.code && say !== s.code.say && 'Can I see the code?',
      s.when && say !== s.when && 'When was that?',
    ].filter(Boolean) as string[];
    return { say, kind: 'answer', go, next: next.slice(0, 2) };
  }
  /** The closest example question, if it is close enough. */
  private best(w: string[], least = 0.6): Reply | undefined {
    const total = w.reduce((n, x) => n + weight(x), 0);
    // a word the site has never heard of is what the question is about, so this is one for Annan
    if (w.some((x) => !(x in LIGHT) && !seen.has(x) && !FITS.has(x))) return undefined;
    let top: Answer | undefined,
      high = 0;
    for (const q of asks) {
      if (q.a.needs && !w.includes(q.a.needs)) continue;
      // "has he been hacked?" is not about JAGI
      if (q.a.chat && w.includes('him') && !w.includes('you') && (!q.w.includes('him') || q.w.includes('you')))
        continue;
      let hit = 0,
        all = 0;
      for (const x of q.w) {
        const v = weight(x);
        all += v;
        if (w.includes(x)) hit += v;
      }
      const score = 0.62 * (hit / total) + 0.38 * (hit / all);
      if (score > high) {
        high = score;
        top = q.a;
      }
    }
    if (!top || high < least) return undefined;
    // small words alone are not enough, unless it is one of the examples word for word
    if (high < 0.74 && !w.some((x) => !(x in LIGHT) && top!.asks.some((q) => words(q).map(base).includes(x))))
      return undefined;
    if (!top.chat) {
      this.about = undefined;
      this.view = undefined;
    }
    return {
      say: top.say,
      kind: top.id === 'contact' || top.id === 'hire' ? 'offer' : top.chat ? 'chat' : 'answer',
      go: top.go,
      next: top.next,
    };
  }
}
