import type { Post } from './types.ts';

/** The articles on Medium, in reading order. The robot shows them in this order too. */
export const posts: Post[] = [
  {
    title: 'Before I Build a Robot, I Tried to Break Its Brain',
    topic: 'Robotics',
    date: '23 November 2026',
    picture: 'board',
    at: '38% 45%',
    line: 'Ten stages of tests on a Raspberry Pi 5, run without a monitor and scored against pass marks set in advance.',
    points: [
      'Covers every stage, from opening the box to the final verdict.',
      'Uses only the parts in the kit, with no extra test equipment.',
      'Names the parts that were left untested, so nothing is passed by accident.',
    ],
    href: 'https://medium.com/@annan42/before-i-build-a-robot-i-tried-to-break-its-brain-6de767c2a20e',
  },
  {
    title: 'Part 1: No Monitor, No Problem',
    topic: 'Robotics',
    date: '25 November 2026',
    picture: 'desk',
    at: '62% 40%',
    line: 'The first four checks, from inspecting the board to measuring its power, all done over the network.',
    points: [
      'Confirms from the revision code that the board really is the 8 GB model.',
      'Holds its supply voltage under load, with no warnings.',
      'Admits the cooler went on after the first boot, so the fan stayed off until a restart.',
    ],
    href: 'https://medium.com/@annan42/part-1-no-monitor-no-problem-d7a0f439bd93',
  },
  {
    title: 'Part 2: Is My SD Card Lying, and Can the Fan Keep Up?',
    topic: 'Robotics',
    date: '25 November 2026',
    picture: 'robot',
    at: '62% 30%',
    line: 'Checks that the memory card is the size it claims, then heats the processor for 45 minutes.',
    points: [
      'Writes a 2 GB file to the card, reads it back and gets an exact match.',
      'Peaks at 59.8 °C, and the processor never slows down.',
      'Finds out why the board only controls a fan that is already there when it starts.',
    ],
    href: 'https://medium.com/@annan42/part-2-is-my-sd-card-lying-and-can-the-fan-keep-up-e25d94b6083c',
  },
  {
    title: 'Part 3: The Camera That Ran Faster Than Physically Possible',
    topic: 'Robotics',
    date: '25 November 2026',
    picture: 'board',
    at: '96% 10%',
    line: 'A frame rate too good to be true, and the mistake in the test that explained it.',
    points: [
      'The first test reports 129 frames a second, which this camera cannot do.',
      'The cause is a start-up pause, counted unevenly between two runs. A warm-up run fixes it.',
      'Two cable lengths pass. The third is marked as not tested.',
    ],
    href: 'https://medium.com/@annan42/part-3-the-camera-that-ran-faster-than-physically-possible-041e03eca0a7',
  },
  {
    title: 'Part 4: The Night the Wi-Fi Vanished',
    topic: 'Robotics',
    date: '25 November 2026',
    picture: 'desk',
    at: '18% 30%',
    line: 'A power cut during shutdown empties the Wi-Fi settings, and there is no screen to see why.',
    points: [
      'Reads the memory card from a virtual machine, without changing it, to find the cause.',
      'Restores the settings from a copy on the boot partition.',
      'Ends with five clean restarts out of five, a 45-minute run and the verdict.',
    ],
    href: 'https://medium.com/@annan42/part-4-the-night-the-wi-fi-vanished-9678a86a1feb',
  },
  {
    title: 'Defending Small Businesses from Cyber Attacks: The SME Security Crisis',
    topic: 'Cyber security',
    date: '15 February 2026',
    picture: 'rack',
    at: '0% 40%',
    line: 'Why small businesses make easy targets, and the lab I set up to test their defences.',
    points: [
      'Explains why attackers go after companies with little protection.',
      'Introduces the lab and its tiers of security, starting from none.',
    ],
    href: 'https://medium.com/@annan42/defending-small-businesses-from-cyber-attacks-the-sme-security-crisis-1a938875561e',
  },
  {
    title: 'Tier 1: When Zero Security Meets Real Attackers',
    topic: 'Cyber security',
    date: '16 February 2026',
    picture: 'rack',
    at: '60% 50%',
    line: 'What happens to an ordinary office PC in the lab when nothing is protecting it.',
    points: [
      'Starts with a scan of the network and a guessed password.',
      'Ends with stored passwords being taken from the machine.',
    ],
    href: 'https://medium.com/@annan42/tier-1-when-zero-security-meets-real-attackers-c6ce553d3b2d',
  },
];
export const blogLine = 'Articles on robot hardware and small business security.';
