import type { Project } from './types.ts';

/** One entry per tower, nearest first. The names are painted on the towers. */
export const projects: Project[] = [
  {
    id: 'emulation',
    title: 'Attack Emulation',
    when: 'MSc dissertation, 2025',
    line: 'Attacks a small company’s network, to see what its defences notice.',
    points: [
      'Attacks three networks by hand, each better defended than the last, and maps every step to MITRE ATT&CK.',
      'With Fail2Ban and Wazuh, three of the four attack stages on the web server are blocked or raise an alert.',
      'The break-in itself raises none, because Wazuh runs on its default rules. The evidence sits unread in the logs.',
    ],
    tools: ['Kali Linux', 'Nmap', 'Hydra', 'Wazuh', 'Fail2Ban'],
    links: [{ text: 'Read about the first network', href: '#article-7' }],
  },
  {
    id: 'court',
    title: 'Court Hearings',
    when: 'Web application',
    line: 'Books and manages video court hearings for a court clerk.',
    points: [
      'Spots overlapping times and blocks the booking.',
      'Keeps today’s hearings current, refreshing every 30 seconds.',
      'Holds on to cancelled hearings, so the record stays complete.',
    ],
    tools: ['Django', 'React', 'PostgreSQL', 'Docker'],
    links: [{ text: 'Code on GitHub', href: 'https://github.com/sudo-annan/court-hearing-system' }],
  },
  {
    id: 'traffic',
    title: 'Traffic Analytics',
    when: '2025',
    line: 'Measures congestion on London’s roads from a map, and stores it next to the weather.',
    points: [
      'Captures the map with a scripted browser.',
      'Counts green, orange and red road pixels with OpenCV, and turns them into one score.',
      'Shows live values and history on a dashboard. The score compares moments, it does not count vehicles.',
    ],
    tools: ['Python', 'FastAPI', 'React', 'PostgreSQL', 'OpenCV', 'Selenium', 'Docker'],
    // The code link stays off until the old weather key is revoked and removed from the history.
    links: [],
  },
  {
    id: 'malware',
    title: 'Malware Classifier',
    when: 'B.E. final-year project, 2020',
    line: 'Draws a file as a picture, and lets two neural networks judge whether it looks like malware.',
    points: [
      'Uploads the file through a React page.',
      'Converts its bytes into a 224 by 224 image in FastAPI.',
      'Scores the image with VGG16 and DenseNet, and reports 0.80 or more as malicious.',
    ],
    tools: ['React', 'FastAPI', 'Keras', 'TensorFlow'],
    links: [{ text: 'Code on GitHub', href: 'https://github.com/sudo-annan/fullstack-malware-classifier' }],
  },
  {
    id: 'purrfect',
    title: 'Purrfect Creations',
    when: 'Take-home exercise, 2022',
    line: 'A dashboard that reads orders from Airtable and shows how the shop is doing.',
    points: [
      'Totals orders, revenue and work in progress.',
      'Charts the most popular products and the status of every order.',
      'Lists the latest orders first.',
    ],
    tools: ['Django', 'Airtable', 'Docker'],
    links: [{ text: 'Code on GitHub', href: 'https://github.com/sudo-annan/Purrfect-Creations' }],
  },
  {
    id: 'pi5',
    title: 'Pi 5 Tests',
    when: 'November 2026',
    line: 'Ten stages that prove a new Raspberry Pi 5 works, before anything is built on top of it.',
    points: [
      'Needs no monitor and no extra test equipment.',
      'Sets every pass mark before the test is run.',
      'Flexes the camera cable through 7,200 frames, with no errors in my run.',
    ],
    tools: ['Raspberry Pi OS', 'Bash'],
    links: [
      { text: 'Code on GitHub', href: 'https://github.com/sudo-annan/pi5-acceptance-tests' },
      { text: 'The story on Medium', href: 'https://medium.com/@annan42' },
    ],
  },
  {
    id: 'annotator',
    title: 'Binary Annotator',
    when: '2026',
    line: 'Reads a compiled Linux program without running it, and says what each function is probably for.',
    points: [
      'Takes the program apart with Ghidra, and collects the strings, API calls and control flow of every function.',
      'Scores each one with written rules, so an analyst can see the evidence behind a label.',
      'Handles 64-bit Linux programs only, and nothing packed or obfuscated.',
    ],
    tools: ['Python', 'Ghidra', 'pyghidra'],
    links: [{ text: 'Code on GitHub', href: 'https://github.com/sudo-annan/binary-semantic-annotator' }],
  },
];
