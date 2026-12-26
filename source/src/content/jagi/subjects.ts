/**
 * Jobs, projects and places that JAGI knows well. A visitor can ask about one and then keep asking: "what tools did
 * he use there?", "when was that?", "tell me more".
 *
 * `more` holds the deeper facts. `on` lists words a question about that fact would use. "Tell me more" goes through
 * them in order, and when they run out JAGI offers to take the visitor to Annan.
 */
export interface Link {
  text: string;
  href: string;
}
export interface Deeper {
  on: string;
  say: string;
  /** The fact answers "how many" or "how much". */
  count?: boolean;
}
export interface Subject {
  id: string;
  kind: 'job' | 'project';
  /** Said in a sentence: "everything I have on Traffic Analytics". */
  call: string;
  /** Names a visitor might use, in small letters. */
  names: string[];
  about: string;
  tools?: string;
  when?: string;
  where?: string;
  security?: string;
  code?: { say: string; go?: Link };
  go?: Link;
  more?: Deeper[];
}

const work = { text: 'Open his experience', href: '#experience' };

export const subjects: Subject[] = [
  // ---------------------------------------------------------------- jobs
  {
    id: 'intech',
    kind: 'job',
    call: 'Intech',
    names: ['intech', 'intech additive', 'intech additive solutions', '3d printing', 'additive'],
    about:
      'At Intech Additive Solutions, Annan was a Senior Software Engineer. He led web development and cloud engineering for four live products in industrial 3D printing, and directed their move to serverless AWS.',
    tools:
      'At Intech he used FastAPI, Django, Node.js, React, Three.js, AWS, Terraform, Kubernetes and GitHub Actions.',
    when: 'He was at Intech from March 2023 to September 2024.',
    where: 'That job was in Bengaluru.',
    security:
      'At Intech he threat-modelled new features, tested the products by hand with Burp Suite and OWASP ZAP, and led the preparation for SOC 2, ISO 27001 and GDPR.',
    go: work,
    more: [
      {
        on: 'product products saas app apps application applications amcosting amexplorer amvarsity amplanning four build built make made',
        say: 'The four products were AMCosting, which prices a 3D print, AMExplorer, which judges how well a part suits printing, AMVarsity, which teaches the subject, and AMPlanning, which takes orders.',
        count: true,
      },
      {
        on: 'migration migrate migrated move moved serverless lambda cost costs bill save saved saving cheaper cloud why reduce reduced impact result results difference achievement achievements money hard hardest difficult challenge challenging challenges proud proudest good well great success',
        say: 'He directed the move from EC2 and S3 to Lambda, API Gateway, Fargate and Cognito. By his own estimate, it cut the cloud bill by about 38%.',
        count: true,
      },
      {
        on: 'architecture architect design designed platform tenant multi structure microservice microservices service services backend system systems',
        say: 'He led the architecture of a multi-tenant platform, with services in FastAPI, a standalone Django login service, and Node.js as the gateway in front of them.',
      },
      {
        on: 'customer customers client clients premises confidential install installation installations onpremise',
        say: 'Some customers could not upload confidential design files, so he delivered AMExplorer on their own premises. He also answered their security questionnaires.',
      },
      {
        on: 'pipeline pipelines deployment deployments deploy release releases delivery devops automate automated automation often frequent faster',
        say: 'He owned two sets of pipelines, in GitHub Actions and Azure DevOps, with SonarQube, Checkov, OWASP ZAP and dependency scans in them. He estimates that deployments became about 40% more frequent.',
        count: true,
      },
      {
        on: 'learn learned new kubernetes gpu gpus cluster eks algorithm algorithms heavy',
        say: 'He set up Kubernetes from scratch, first on EC2 and later on Amazon EKS, to run algorithm servers that needed GPUs.',
      },
      {
        on: 'pentest penetration outside external third vendor findings finding audit audits',
        say: 'He scoped an outside penetration test, and managed it until every finding was closed. He also prepared the evidence for the audits.',
      },
      {
        on: 'threat threats model modelled modelling modeling stride risk risks attack attacks tree trees stakeholder stakeholders',
        say: 'He used STRIDE to threat-model new features, and attack trees to explain the risks to stakeholders.',
      },
      {
        on: 'team lead led mentor mentored junior juniors review reviews hiring people colleague colleagues manage managed',
        say: 'He led code reviews, mentored junior developers, and helped with hiring.',
      },
      {
        on: 'database databases data store stored sql',
        say: 'He worked with MySQL, PostgreSQL, MongoDB and Redis there, then with Amazon RDS after the move to serverless.',
      },
      {
        on: 'monitor monitoring logs logging incident incidents alert alerts',
        say: 'He centralised logs and monitoring with CloudWatch, CloudTrail and Prometheus. By his own estimate, incidents were found and fixed about 45% faster.',
        count: true,
      },
      {
        on: 'test tests testing tested unit quality pytest bug bugs',
        say: 'He wrote unit, integration and production-level tests with pytest, and tested the products by hand for weaknesses.',
      },
      {
        on: 'payment payments stripe login auth authentication sign signin auth0 cognito',
        say: 'He integrated Stripe for payments, and sign-in with Auth0, which later moved to Amazon Cognito.',
      },
    ],
  },
  {
    id: 'nighthack',
    kind: 'job',
    call: 'Nighthack Labs',
    names: ['nighthack', 'nighthack labs', 'night hack'],
    about:
      'At Nighthack Labs, Annan was a Software Engineer working across machine learning, web services and security testing. He assessed a live payment gateway, and trained models that find chemical compounds in patents.',
    tools: 'At Nighthack Labs he used FastAPI, Flask, PyTorch, BioBERT, TypeScript, Docker, Burp Suite and OWASP ZAP.',
    when: 'He was at Nighthack Labs from January 2021 to May 2022.',
    where: 'That job was in Bengaluru.',
    security:
      'At Nighthack Labs he assessed the security of a live payment gateway, found critical flaws and led the fixes until they were verified. He also reviewed Python and Rails code for common web weaknesses.',
    go: work,
    more: [
      {
        on: 'machine learning model models ml ai train trained chemical compound compounds patent patents accuracy accurate pharmaceutical',
        say: 'He read the patents with OCR, turned the compounds into a form that models can use, and compared Random Forest, Google AutoML and BioBERT. Accuracy went from about 82% to 97%.',
        count: true,
      },
      {
        on: 'payment gateway flaw flaws vulnerability vulnerabilities find found critical fix fixed fixes pentest assess assessed',
        say: 'He tested the payment gateway with OWASP ZAP, Burp Suite and JMeter, found critical flaws, and led the fixes until they were verified. I leave out the details, because they belong to the client.',
      },
      {
        on: 'web platform platforms service services backend api apis frontend website',
        say: 'He developed FastAPI and Flask services that worked next to Ruby on Rails back ends, and front ends in TypeScript.',
      },
      {
        on: 'serve served deploy deployed docker cloud aws production',
        say: 'He served the trained models as access-controlled FastAPI services, in Docker on AWS.',
      },
      {
        on: 'team scrum agile jira process document documentation postman',
        say: 'He worked in Scrum with Jira, side by side with the Research Head, and published the API documentation as Postman collections.',
      },
    ],
  },
  {
    id: 'epic',
    kind: 'job',
    call: 'Epic.one',
    names: ['epic', 'epic one', 'epicone'],
    about:
      'Annan was an intern at Epic.one, a startup whose app gathers loyalty points in one wallet. He developed a login service in Django, FastAPI services for the wallet, and a central place to search the logs.',
    tools: 'At Epic.one he used Django, FastAPI and the ELK stack.',
    when: 'He was at Epic.one from January to May 2020.',
    where: 'That internship was in Bengaluru.',
    go: work,
    more: [
      {
        on: 'log logs logging elk elasticsearch search monitor monitoring',
        say: 'He deployed a central ELK stack, so that logs from every service could be searched in one place.',
      },
      {
        on: 'login auth authentication oauth sign wallet service services',
        say: 'The login service was in Django with an OAuth 2.0 prototype. The wallet services were in FastAPI.',
      },
      {
        on: 'test tests testing tested automate automated tool tools alert alerts health',
        say: 'He tested the APIs behind the mobile app, automated the tests, and wrote internal tools for alerts and health checks.',
      },
      {
        on: 'covid campaign ruby rails sinatra',
        say: 'He also contributed a microservice to a COVID-19 campaign, in Ruby.',
      },
    ],
  },
  {
    id: 'reward360',
    kind: 'job',
    call: 'Reward360',
    names: ['reward360', 'reward 360', 'reward'],
    about:
      'Annan was an intern at Reward360. He studied why loyalty transactions failed, automated the analysis in Python, and set up a three-node Cassandra cluster on AWS.',
    tools: 'At Reward360 he used Python, Flask, Cassandra and AWS.',
    when: 'He was at Reward360 from June to August 2019.',
    where: 'That internship was in Bengaluru.',
    go: work,
    more: [
      {
        on: 'data analysis analyse analyze transactions failed gigabytes pandas',
        say: 'He worked through gigabytes of failed transactions with pandas, NumPy and SciPy, and automated the analysis.',
        count: true,
      },
      {
        on: 'survey customer customers generation young user users behaviour',
        say: 'He also ran a field survey on what Generation Z expects from loyalty programmes.',
      },
    ],
  },
  {
    id: 'ambassador',
    kind: 'job',
    call: 'that role',
    names: ['ambassador', 'student ambassador', 'international student ambassador'],
    about:
      'Annan represented the University of York to its international students, part-time alongside his MSc. He led campus tours and student panels, and linked students with the departments.',
    when: 'He was a Student Ambassador from November 2024 to December 2025.',
    where: 'That was at the University of York.',
    go: work,
    more: [
      {
        on: 'learn learned skill skills help helped people communication explain',
        say: 'It had him explaining unfamiliar systems to people from many backgrounds, in person and on social media. That is useful practice for anyone who writes security reports.',
      },
    ],
  },
  // ---------------------------------------------------------------- projects
  {
    id: 'emulation',
    kind: 'project',
    call: 'his dissertation',
    names: [
      'attack emulation',
      'cyber attack emulation',
      'emulation',
      'dissertation',
      'thesis',
      'masters thesis',
      'msc thesis',
      'masters dissertation',
      'msc dissertation',
      'masters project',
      'msc project',
      'attack lab',
      'sme networks',
      'small business networks',
    ],
    about:
      'In his MSc dissertation, he set up a small company’s network in a lab, attacked it by hand, and did it again as the defences got better, to see what the defenders would notice.',
    tools:
      'He attacked from Kali Linux with Nmap, WPScan, Hydra, Gobuster and Mimikatz. The defence used Fail2Ban, Sysmon and Wazuh, with VirtualBox underneath.',
    when: 'He did his dissertation in 2025.',
    where: 'He did it for his MSc at the University of York.',
    code: {
      say: 'There is no code to show for this one, but he has started to write it up on Medium.',
      go: { text: 'Read about the first network', href: '#article-7' },
    },
    go: { text: 'Open Attack Emulation', href: '#emulation' },
    more: [
      {
        on: 'result results find found finding findings conclusion conclusions outcome detect detected detection notice noticed alert alerts blocked learn learned lesson discover',
        say: 'With Fail2Ban and Wazuh in place, three of the four attack stages on the web server were blocked or raised an alert. The break-in itself did not, because Wazuh ran on its default rules.',
        count: true,
      },
      {
        on: 'tier tiers three network setup set machines lab virtual environment stage stages levels version versions',
        say: 'There were three versions of the network: a single Windows machine with no monitoring, a small office with a domain controller and a WordPress server, and the same office with account lockout, Fail2Ban and Wazuh.',
        count: true,
      },
      {
        on: 'attack attacks attacked hack hacked break broke exploit exploited how wordpress plugin password root step steps mitre',
        say: 'He guessed a remote desktop password in the first network. In the last one he got in through a vulnerable WordPress plugin, then became root through a reused password. Every step maps to MITRE ATT&CK.',
      },
      {
        on: 'why matter matters important useful advice small business businesses company companies sme takeaway recommend',
        say: 'The evidence was in the logs all along, and nothing raised the alarm. A small company can fix much of that with free tools, as long as someone tunes them.',
      },
      {
        on: 'limit limits limitation limitations weakness fail failed honest wrong',
        say: 'He is clear about its limits: it was a lab, attacked by the person who set it up, and his attempt to move on into the domain failed.',
      },
    ],
  },
  {
    id: 'annotator',
    kind: 'project',
    call: 'Binary Annotator',
    names: ['annotator', 'binary annotator', 'binary semantic annotator', 'semantic annotator', 'binary'],
    about:
      'Binary Annotator reads a compiled Linux program without running it, and says what each function is probably for, with a score and the evidence behind it.',
    tools: 'Binary Annotator is written in Python, and uses Ghidra to take programs apart.',
    when: 'Binary Annotator is from 2026.',
    code: {
      say: 'The code for Binary Annotator is on GitHub.',
      go: { text: 'Open the code', href: 'https://github.com/sudo-annan/binary-semantic-annotator' },
    },
    go: { text: 'Open Binary Annotator', href: '#annotator' },
    more: [
      {
        on: 'how work works method rule rules ml ai machine learning label labels decide score scores why',
        say: 'It pulls out the strings, API calls and control flow of each function, and scores them with written rules. He chose rules over machine learning so that an analyst can see why it picked a label.',
      },
      {
        on: 'result results test tested tests function functions openssl accurate accuracy many',
        say: 'He ran it over 7,335 functions. In OpenSSL it labelled 15.7% of 3,994 functions as cryptography, and it still worked on his test programs with the symbol names removed.',
        count: true,
      },
      {
        on: 'limit limits limitation limitations cannot malware packed windows',
        say: 'It reads 64-bit Linux programs only, gives each function one label, and does not handle packed or obfuscated code.',
      },
    ],
  },
  {
    id: 'court',
    kind: 'project',
    call: 'Court Hearings',
    names: ['court', 'court hearings', 'court hearing', 'court hearing system'],
    about:
      'Court Hearings books and manages video court hearings for a court clerk. It spots overlapping times and blocks the booking, and it keeps cancelled hearings so the record stays complete.',
    tools: 'Court Hearings uses Django, React, PostgreSQL and Docker.',
    code: {
      say: 'The code for Court Hearings is on GitHub.',
      go: { text: 'Open the code', href: 'https://github.com/sudo-annan/court-hearing-system' },
    },
    go: { text: 'Open Court Hearings', href: '#court' },
    more: [
      {
        on: 'overlap overlaps conflict conflicts double booking bookings delete deleted cancel cancelled refresh live',
        say: 'The list of today’s hearings refreshes every 30 seconds. A cancelled hearing stays on record with its status, because courts need the history.',
      },
    ],
  },
  {
    id: 'traffic',
    kind: 'project',
    call: 'Traffic Analytics',
    names: ['traffic', 'traffic analytics', 'congestion', 'london traffic'],
    about:
      'Traffic Analytics measures congestion on London’s roads from a map, and stores it next to the weather. It counts green, orange and red road pixels and turns them into one score.',
    tools: 'Traffic Analytics uses Python, FastAPI, React, PostgreSQL, OpenCV, Selenium and Docker.',
    when: 'Traffic Analytics is from 2025.',
    code: { say: 'The code for Traffic Analytics is not linked here yet. Annan can tell you more about it.' },
    go: { text: 'Open Traffic Analytics', href: '#traffic' },
    more: [
      {
        on: 'how work works map picture browser pixel pixels colour colours score measure measures weather',
        say: 'A scripted browser takes a picture of the map, OpenCV counts the coloured pixels, and the score goes into PostgreSQL with the weather. A React dashboard shows live values and history.',
      },
      {
        on: 'limit limits limitation limitations accurate accuracy vehicle vehicles car cars predict prediction',
        say: 'He is careful with the score: it compares one moment with another, and does not count vehicles or predict anything.',
        count: true,
      },
    ],
  },
  {
    id: 'malware',
    kind: 'project',
    call: 'Malware Classifier',
    names: ['malware', 'malware classifier', 'malware project', 'final year project'],
    about:
      'Malware Classifier draws a file as a picture, and lets two neural networks judge whether it looks like malware. It was his final-year engineering project.',
    tools: 'Malware Classifier uses React, FastAPI, Keras and TensorFlow.',
    when: 'Malware Classifier is from 2020.',
    code: {
      say: 'The code for Malware Classifier is on GitHub.',
      go: { text: 'Open the code', href: 'https://github.com/sudo-annan/fullstack-malware-classifier' },
    },
    go: { text: 'Open Malware Classifier', href: '#malware' },
    more: [
      {
        on: 'how work works picture image bytes network networks neural score vgg16 densenet model models',
        say: 'It turns the bytes of a file into a 224 by 224 image. VGG16 and DenseNet both score the image, and 0.80 or more is reported as malicious.',
      },
      {
        on: 'accurate accuracy good reliable score percent',
        say: 'He publishes no accuracy figure for it, so I will not quote one.',
        count: true,
      },
    ],
  },
  {
    id: 'purrfect',
    kind: 'project',
    call: 'Purrfect Creations',
    names: [
      'purrfect',
      'purrfect creations',
      'purrfect creation',
      'perfect creations',
      'purfect creations',
      'purfect',
      'orders dashboard',
      'airtable',
    ],
    about:
      'Purrfect Creations is a dashboard that reads orders from Airtable and shows how the shop is doing. Annan wrote it as a take-home exercise.',
    tools: 'Purrfect Creations uses Django, Airtable and Docker.',
    when: 'Purrfect Creations is from 2022.',
    code: {
      say: 'The code for Purrfect Creations is on GitHub.',
      go: { text: 'Open the code', href: 'https://github.com/sudo-annan/Purrfect-Creations' },
    },
    go: { text: 'Open Purrfect Creations', href: '#purrfect' },
    more: [
      {
        on: 'show shows chart charts order orders revenue sales best seller sellers popular',
        say: 'It totals the orders and the revenue, charts the most popular products, and lists the latest orders first.',
      },
    ],
  },
  {
    id: 'pi5',
    kind: 'project',
    call: 'the Raspberry Pi 5 tests',
    names: ['pi', 'pi 5', 'pi5', 'raspberry', 'raspberry pi', 'raspberry pi 5', 'acceptance tests'],
    about:
      'Annan put a new Raspberry Pi 5 through ten stages of tests before building anything on it, without a monitor or extra equipment. It passed with no hardware faults.',
    tools: 'The tests run on Raspberry Pi OS, in Bash.',
    when: 'The Raspberry Pi 5 tests are from November 2026.',
    code: {
      say: 'The tests are on GitHub.',
      go: { text: 'Open the code', href: 'https://github.com/sudo-annan/pi5-acceptance-tests' },
    },
    go: { text: 'Open Pi 5 Tests', href: '#pi5' },
    more: [
      {
        on: 'stage stages power heat temperature storage result results voltage pass passed hot',
        say: 'He tested power, storage, cooling, the camera, the cables, and then everything at once. The voltage never fell below 5.05 V, and the heat peaked at 59.8 °C with no slowdown.',
        count: true,
      },
      {
        on: 'camera frame frames fast faster speed fps mistake mistakes wrong went',
        say: 'The camera first measured 129 frames a second, which its sensor cannot do. He found the mistake in his own test, and the honest figure was 120.1.',
        count: true,
      },
      {
        on: 'wifi network vanish vanished recover recovered repair repaired fix fixed fail failed vanishing',
        say: 'One night the board never came back on the Wi-Fi. He read its memory card from another machine, found two empty network files, and repaired them.',
      },
    ],
  },
  {
    id: 'zeekark',
    kind: 'project',
    call: 'Zeekark',
    names: ['zeekark', 'rover', 'his robot', 'the robot', 'robot project', 'the big robot', 'big robot', 'raspbot'],
    about:
      'Zeekark is the robot in the reception, still under construction. It is a Yahboom Raspbot V2 kit on four mecanum wheels, with a Raspberry Pi 5, a camera and distance sensors. Today it drives from an app and shows live video.',
    tools:
      'Zeekark runs on a Raspberry Pi 5, on the maker’s software for now. The next step is to run Annan’s own code.',
    code: { say: 'The code for Zeekark is private for now.' },
    go: { text: 'Meet Zeekark', href: '#robot' },
    more: [
      {
        on: 'next plan plans future autonomous itself ai intelligent finished drive obstacle',
        say: 'Next, he wants to run his own code on it, and to have it stop by itself before an obstacle.',
      },
    ],
  },
];
