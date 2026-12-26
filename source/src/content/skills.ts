import type { Skill } from './types.ts';

/** One entry per drawer, left to right, top row first. The names are painted on the drawers. */
export const skills: Skill[] = [
  { name: 'Python', where: 'Every technical role I have had, and most of my own projects.' },
  { name: 'JavaScript', where: 'Web front ends and an API gateway at Intech, and web work at Nighthack Labs.' },
  { name: 'React', where: 'Product front ends at Intech, and the dashboard in Traffic Analytics.' },
  { name: 'FastAPI', where: 'Services at Intech, Nighthack Labs and Epic.one, and the API behind Traffic Analytics.' },
  {
    name: 'Django',
    where: 'An authentication service at Intech, a login service at Epic.one, and the Purrfect Creations dashboard.',
  },
  {
    name: 'PostgreSQL',
    where: 'Product databases at Intech, Nighthack Labs and Epic.one, and the history in Traffic Analytics.',
  },
  {
    name: 'AWS',
    where: 'Lambda, API Gateway, Fargate, Cognito and EKS at Intech. EC2 at Nighthack Labs and Reward360.',
  },
  { name: 'Docker', where: 'Services at Intech and Nighthack Labs, and Traffic Analytics.' },
  { name: 'Terraform', where: 'The infrastructure behind four products at Intech.' },
  { name: 'Burp Suite', where: 'Testing products by hand at Intech, and a live payment gateway at Nighthack Labs.' },
  { name: 'OWASP ZAP', where: 'Scans in the pipelines at Intech, and a live payment gateway at Nighthack Labs.' },
  { name: 'Nmap', where: 'Security testing at Intech, and the attack lab for my MSc dissertation.' },
];
