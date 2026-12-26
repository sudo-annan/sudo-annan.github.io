import type { ContactLine, Fact } from './types.ts';

export const name = 'Mohammed Annan';
export const role = 'Software engineer with an MSc in Cyber Security';
export const intro =
  'Call me Annan. I’m a software engineer in Leeds, with an MSc in Cyber Security from the University of York.';

export const contact: ContactLine[] = [
  { label: 'Email', text: 'annankandlur@gmail.com', href: 'mailto:annankandlur@gmail.com' },
  { label: 'Code', text: 'GitHub', href: 'https://github.com/sudo-annan' },
  { label: 'Writing', text: 'Medium', href: 'https://medium.com/@annan42' },
  { label: 'Work', text: 'LinkedIn', href: 'https://www.linkedin.com/in/mohammed-annan-191714155/' },
];

export const robot = {
  name: 'Zeekark',
  line: 'An intelligent robot, still under construction',
  facts: [
    { label: 'Body', text: 'Yahboom Raspbot V2 kit on four mecanum wheels' },
    { label: 'Computer', text: 'Raspberry Pi 5' },
    { label: 'Senses', text: 'Camera, distance sensor and line sensors' },
    { label: 'Today', text: 'Drives from an app and shows live video, on the maker’s software' },
    { label: 'Next', text: 'Run my own code, and stop by itself before an obstacle' },
  ] satisfies Fact[],
};
