import type { Certificate } from './types.ts';

export const summary =
  'MSc Cyber Security, University of York. BE Computer Science and Engineering, Ramaiah Institute of Technology.';

/** In shelf order: top shelf first. */
export const certificates: Certificate[] = [
  {
    id: 'bsc',
    title: 'Bachelor of Engineering, Computer Science and Engineering',
    issuer: 'Ramaiah Institute of Technology, Visvesvaraya Technological University',
    when: '2016 to 2020',
    note: 'First Class with Distinction',
  },
  { id: 'msc', title: 'MSc Cyber Security', issuer: 'University of York', when: '2024 to 2025', note: 'Merit' },
  {
    id: 'ncsc',
    title: 'NCSC-certified degree',
    issuer: 'National Cyber Security Centre and the University of York',
    when: '2024 to 2025',
    note: 'Confirms that the MSc is certified by the NCSC',
  },
  {
    id: 'award',
    title: 'Departmental Prize, Highest Performing Student',
    issuer: 'Department of Computer Science, University of York',
    when: 'January 2026',
    note: 'For the MSc Cyber Security',
  },
  {
    id: 'dl',
    title: 'Deep Learning Specialization',
    issuer: 'DeepLearning.AI on Coursera',
    when: 'January 2020',
    note: 'Five courses',
  },
  {
    id: 'amb',
    title: 'International Student Ambassador',
    issuer: 'University of York',
    when: 'November 2024 to December 2025',
  },
];

export const board = {
  title: 'Raspberry Pi 5',
  text: 'I tested one of these in ten stages before it went inside the robot.',
};
