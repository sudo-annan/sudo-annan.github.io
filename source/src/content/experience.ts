import type { Role } from './types.ts';

/** Newest first. */
export const experience: Role[] = [
  {
    id: 'york',
    title: 'International Student Ambassador',
    company: 'University of York',
    years: '2024 to 2025',
    when: 'November 2024 to December 2025, York',
    summary: 'Represented the university to its international students, part-time alongside my MSc.',
    points: [
      'Led campus tours, student panels and outreach events for prospective and current students.',
      'Acted as the link between students and university departments.',
      'Explained unfamiliar systems to people from many backgrounds, in person and on social media.',
    ],
  },
  {
    id: 'intech',
    title: 'Senior Software Engineer',
    company: 'Intech Additive Solutions',
    years: '2023 to 2024',
    when: 'March 2023 to September 2024, Bengaluru',
    open: true,
    summary: 'Led web development and cloud engineering for four live SaaS products in industrial 3D printing.',
    points: [
      'Directed the move of all four products from servers to serverless AWS.',
      'Delivered front ends in React, with Three.js to show 3D parts in the browser.',
      'Threat-modelled new features, and tested the products by hand with Burp Suite and OWASP ZAP.',
      'Led the preparation for SOC 2, ISO 27001 and GDPR.',
      'Ran code reviews and mentored junior developers.',
    ],
    tools: ['FastAPI', 'Django', 'Node.js', 'React', 'Three.js', 'AWS', 'Terraform', 'Kubernetes', 'GitHub Actions'],
  },
  {
    id: 'nighthack',
    title: 'Software Engineer',
    company: 'Nighthack Labs',
    years: '2021 to 2022',
    when: 'January 2021 to May 2022, Bengaluru',
    summary: 'Worked across machine learning, web services and security testing at a research-led consultancy.',
    points: [
      'Trained models that find relevant chemical compounds in patent documents for a pharmaceutical client.',
      'Assessed the security of a live payment gateway, found critical flaws and led the fixes until they were verified.',
      'Developed services in FastAPI and Flask, with front ends in TypeScript.',
      'Reviewed Python and Rails code for common web weaknesses.',
    ],
    tools: ['FastAPI', 'Flask', 'PyTorch', 'BioBERT', 'TypeScript', 'Docker', 'Burp Suite', 'OWASP ZAP'],
  },
  {
    id: 'epic',
    title: 'Intern',
    company: 'Epic.one',
    years: '2020',
    when: 'January to May 2020, Bengaluru',
    summary: 'Joined a startup whose mobile app gathers loyalty points from many partners in one wallet.',
    points: [
      'Developed a login service in Django, and FastAPI services for the wallet.',
      'Deployed a central ELK stack, so logs from every service could be searched in one place.',
      'Automated tests, and wrote internal tools for alerts and health checks.',
    ],
  },
  {
    id: 'reward360',
    title: 'Intern',
    company: 'Reward360 Global Services',
    years: '2019',
    when: 'June to August 2019, Bengaluru',
    summary: 'Studied why loyalty transactions failed, and what younger customers expect.',
    points: [
      'Analysed gigabytes of failed transactions in Python, and automated the analysis.',
      'Configured a three-node Cassandra cluster on AWS, reached through a Flask API.',
      'Ran a field survey on what Generation Z expects from loyalty programmes.',
    ],
  },
];
