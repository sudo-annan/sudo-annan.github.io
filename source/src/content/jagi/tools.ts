/** Tools and languages, with where he used them. Several names for one tool go in one entry. */
export const tools: Array<{ names: string[]; say: string }> = [
  { names: ['python'], say: 'Yes. He has used Python in every technical role, and in most of his own projects.' },
  {
    names: ['javascript', 'java script', 'js'],
    say: 'Yes. He wrote web front ends and an API gateway in JavaScript at Intech, and web work at Nighthack Labs.',
  },
  { names: ['typescript', 'ts'], say: 'Yes. He wrote front ends in TypeScript at Nighthack Labs.' },
  {
    names: ['react', 'reactjs', 'redux'],
    say: 'Yes. He delivered product front ends in React and Redux at Intech, and the dashboard in Traffic Analytics.',
  },
  {
    names: ['three', 'threejs', 'three js', '3d'],
    say: 'Yes. At Intech he used Three.js to show 3D parts in the browser.',
  },
  {
    names: ['node', 'nodejs', 'node js', 'express'],
    say: 'Yes. He used Node.js with Express as the API gateway at Intech.',
  },
  {
    names: ['html', 'css', 'bootstrap'],
    say: 'Yes. It is part of the front ends he delivered at Intech and Nighthack Labs.',
  },
  {
    names: ['fastapi', 'fast api'],
    say: 'Yes. He wrote FastAPI services at Intech, Nighthack Labs and Epic.one, and the API behind Traffic Analytics.',
  },
  {
    names: ['django'],
    say: 'Yes. He used Django for an authentication service at Intech, a login service at Epic.one, and the Purrfect Creations dashboard.',
  },
  { names: ['flask'], say: 'Yes. He used Flask at Nighthack Labs and Reward360.' },
  {
    names: ['ruby', 'rails', 'ruby on rails', 'sinatra'],
    say: 'He has worked with it, mostly next to existing Rails back ends at Nighthack Labs, and would not call himself a Rails developer. Python is his main language.',
  },
  {
    names: ['cplusplus'],
    say: 'He uses C++ for data structures and algorithms, and has not used it in production. Python is his main language.',
  },
  {
    names: ['postgres', 'postgresql', 'sql', 'database', 'databases'],
    say: 'Yes. He used PostgreSQL for product databases at Intech, Nighthack Labs and Epic.one, and in Traffic Analytics.',
  },
  {
    names: ['mysql', 'mongodb', 'mongo', 'redis', 'rds'],
    say: 'Yes. He worked with MySQL, PostgreSQL, MongoDB and Redis at Intech, and with Amazon RDS after the move to serverless.',
  },
  { names: ['cassandra', 'nosql'], say: 'Yes. He set up a three-node Cassandra cluster at Reward360.' },
  { names: ['rabbitmq', 'message queue', 'message queues'], say: 'Yes. He used RabbitMQ at Intech and Epic.one.' },
  {
    names: [
      'aws',
      'amazon web services',
      'lambda',
      'fargate',
      'cognito',
      'eks',
      'ec2',
      's3',
      'api gateway',
      'iam',
      'waf',
    ],
    say: 'Yes. At Intech he worked with Lambda, API Gateway, Fargate, Cognito and EKS. He used EC2 at Nighthack Labs and Reward360.',
  },
  {
    names: ['azure', 'azure devops'],
    say: 'He ran delivery pipelines in Azure DevOps at Intech. For the cloud itself he uses AWS.',
  },
  {
    names: ['gcp', 'google cloud', 'automl'],
    say: 'He used Google Cloud to train models at Nighthack Labs. For everything else he uses AWS.',
  },
  {
    names: ['docker', 'containers'],
    say: 'Yes. He used Docker at Intech and Nighthack Labs, and in several of his own projects.',
  },
  {
    names: ['kubernetes', 'k8s'],
    say: 'Yes. He set up Kubernetes from scratch at Intech, first on EC2 and later on Amazon EKS.',
  },
  {
    names: ['terraform', 'infrastructure as code'],
    say: 'Yes. He wrote the infrastructure behind four products at Intech in Terraform.',
  },
  {
    names: ['github actions', 'ci cd', 'cicd', 'pipelines'],
    say: 'Yes. He used GitHub Actions at Intech, with OWASP ZAP scans in the pipelines.',
  },
  {
    names: ['prometheus', 'cloudwatch', 'cloudtrail'],
    say: 'Yes. He centralised logs and monitoring at Intech with CloudWatch, CloudTrail and Prometheus.',
  },
  {
    names: ['elk', 'elasticsearch', 'kibana', 'logstash', 'logging'],
    say: 'Yes. He deployed a central ELK stack at Epic.one, so logs from every service could be searched in one place.',
  },
  {
    names: ['burp', 'burp suite', 'burpsuite'],
    say: 'Yes. He tested products by hand with Burp Suite at Intech, and a live payment gateway at Nighthack Labs.',
  },
  {
    names: ['zap', 'owasp zap', 'owasp'],
    say: 'Yes. He ran OWASP ZAP scans in the pipelines at Intech, and used it on a live payment gateway at Nighthack Labs.',
  },
  {
    names: ['owasp top 10', 'owasp top ten', 'top 10', 'top ten', 'secure coding', 'secure code review'],
    say: 'Yes. He reviewed Python and Rails code for the OWASP Top 10 at Nighthack Labs.',
  },
  {
    names: ['nmap'],
    say: 'Yes. He used Nmap for security testing at Intech, and in the attack lab for his MSc dissertation.',
  },
  {
    names: ['sonarqube', 'checkov', 'sast', 'dast', 'static analysis', 'dependency scanning'],
    say: 'Yes. He ran SonarQube, Checkov, OWASP ZAP and dependency scans in the delivery pipelines at Intech.',
  },
  {
    names: ['wazuh', 'siem', 'fail2ban', 'sysmon'],
    say: 'Yes, in the lab for his dissertation. He used Wazuh, Sysmon and Fail2Ban there to see which attacks get noticed.',
  },
  {
    names: ['wireshark', 'tcpdump', 'packet capture'],
    say: 'Yes. He used Wireshark and tcpdump in the lab for his dissertation.',
  },
  {
    names: ['kali', 'kali linux', 'hydra', 'wpscan', 'gobuster', 'mimikatz', 'crackmapexec', 'enum4linux', 'netcat'],
    say: 'Yes. He attacked his dissertation lab from Kali Linux, with Nmap, WPScan, Gobuster, Hydra and Mimikatz.',
  },
  {
    names: ['mitre', 'mitre attack', 'mitre att ck', 'att ck', 'mitre att and ck'],
    say: 'Yes. He mapped every attack in his dissertation to MITRE ATT&CK.',
  },
  {
    names: ['active directory', 'domain controller', 'windows server'],
    say: 'He ran a small office with a Windows domain controller in his dissertation lab, and attacked it himself.',
  },
  {
    names: ['ghidra', 'pyghidra'],
    say: 'Yes. Binary Annotator uses Ghidra to take compiled programs apart.',
  },
  { names: ['pytorch', 'torch'], say: 'Yes. He used PyTorch at Nighthack Labs.' },
  {
    names: ['biobert', 'bert'],
    say: 'Yes. He used BioBERT at Nighthack Labs, to find chemical compounds in patent documents.',
  },
  {
    names: ['tensorflow', 'keras'],
    say: 'Yes. He used Keras at Nighthack Labs, and Keras with TensorFlow in Malware Classifier.',
  },
  {
    names: ['pandas', 'numpy', 'scipy'],
    say: 'Yes. He used pandas and NumPy at Nighthack Labs and Reward360.',
  },
  {
    names: ['opencv', 'computer vision', 'image processing'],
    say: 'Yes. Traffic Analytics uses OpenCV to count the colours of the roads.',
  },
  { names: ['copilot', 'github copilot', 'cursor'], say: 'Yes. He used GitHub Copilot and Cursor at Intech.' },
  { names: ['selenium'], say: 'Yes. Traffic Analytics uses Selenium to capture the map.' },
  {
    names: ['threat modelling', 'threat modeling', 'threat model', 'threat models', 'stride'],
    say: 'Yes. He threat-modelled new features at Intech with STRIDE, and used attack trees to explain the risks.',
  },
  {
    names: ['pytest', 'unit testing', 'jmeter'],
    say: 'Yes. He wrote tests with pytest at Intech, and used JMeter at Nighthack Labs.',
  },
  {
    names: ['jira', 'scrum', 'agile', 'postman'],
    say: 'Yes. He worked in Scrum with Jira at Nighthack Labs, and published his API documentation in Postman.',
  },
  {
    names: ['stripe', 'auth0', 'oauth'],
    say: 'Yes. He integrated Stripe payments and Auth0 sign-in at Intech, and an OAuth 2.0 prototype at Epic.one.',
  },
  { names: ['git', 'version control'], say: 'Yes. His code is on GitHub, under sudo-annan.' },
  {
    names: ['bash', 'shell', 'linux', 'ubuntu'],
    say: 'Yes. He automated servers with Bash on Ubuntu at Intech, and his Raspberry Pi 5 tests run in Bash.',
  },
];

/**
 * Tools that are NOT on his record. JAGI says so, and names the closest thing he has done.
 * If he picks one up, take it out of here and add it to the list above.
 */
export const missing: Array<{ names: Record<string, string>; near: string }> = [
  {
    names: {
      java: 'Java',
      kotlin: 'Kotlin',
      scala: 'Scala',
      csharp: 'C#',
      rust: 'Rust',
      golang: 'Go',
      php: 'PHP',
      perl: 'Perl',
      elixir: 'Elixir',
      haskell: 'Haskell',
      matlab: 'MATLAB',
      cobol: 'COBOL',
    },
    near: 'His main language is Python, with JavaScript and TypeScript for the web, and every job so far has had him pick up something new.',
  },
  {
    names: {
      vue: 'Vue',
      vuejs: 'Vue',
      svelte: 'Svelte',
      nextjs: 'Next.js',
      'next js': 'Next.js',
      ember: 'Ember',
      jquery: 'jQuery',
      'spring boot': 'Spring Boot',
      laravel: 'Laravel',
      graphql: 'GraphQL',
      grpc: 'gRPC',
      wordpress: 'WordPress development',
    },
    near: 'The closest things I can show you are React front ends and services in FastAPI and Django.',
  },
  {
    names: {
      ios: 'iOS',
      android: 'Android',
      swift: 'Swift',
      flutter: 'Flutter',
      dart: 'Dart',
      'react native': 'React Native',
      'mobile developer': 'mobile development',
      'mobile apps': 'mobile development',
    },
    near: 'The closest is Epic.one, where he wrote services for a mobile app and tested the APIs behind it.',
  },
  {
    names: {
      kafka: 'Kafka',
      spark: 'Spark',
      hadoop: 'Hadoop',
      airflow: 'Airflow',
      snowflake: 'Snowflake',
      databricks: 'Databricks',
      tableau: 'Tableau',
      'power bi': 'Power BI',
      dynamodb: 'DynamoDB',
      oracle: 'Oracle',
    },
    near: 'The closest are RabbitMQ, Cassandra and PostgreSQL, which he has used at work.',
  },
  {
    names: {
      ansible: 'Ansible',
      puppet: 'Puppet',
      chef: 'Chef',
      jenkins: 'Jenkins',
      gitlab: 'GitLab',
      helm: 'Helm',
      openshift: 'OpenShift',
      pulumi: 'Pulumi',
      cloudformation: 'CloudFormation',
      grafana: 'Grafana',
      datadog: 'Datadog',
    },
    near: 'The closest are Terraform, GitHub Actions, Kubernetes and Prometheus, which he used at Intech.',
  },
  {
    names: {
      splunk: 'Splunk',
      sentinel: 'Sentinel',
      crowdstrike: 'CrowdStrike',
      qradar: 'QRadar',
      edr: 'EDR tools',
      snort: 'Snort',
      suricata: 'Suricata',
    },
    near: 'The closest is his dissertation lab, where he used Wazuh and Sysmon to see which attacks get noticed.',
  },
  {
    names: {
      metasploit: 'Metasploit',
      'cobalt strike': 'Cobalt Strike',
      semgrep: 'Semgrep',
      snyk: 'Snyk',
      veracode: 'Veracode',
      fortify: 'Fortify',
      frida: 'Frida',
      'ida pro': 'IDA Pro',
    },
    near: 'What he does use is Burp Suite, OWASP ZAP and Nmap at work, and Ghidra in his own time.',
  },
  {
    names: {
      oscp: 'OSCP',
      osce: 'OSCE',
      oswe: 'OSWE',
      cissp: 'CISSP',
      ceh: 'CEH',
      'certified ethical hacker': 'CEH',
      crest: 'CREST',
      comptia: 'CompTIA certificate',
      'security plus': 'Security+',
      cisa: 'CISA',
      cism: 'CISM',
      gpen: 'GPEN',
      'aws certified': 'AWS certificate',
      'aws certification': 'AWS certificate',
      'aws certificate': 'AWS certificate',
      cka: 'CKA',
    },
    near: 'What I can show you is an NCSC-certified MSc from York, with the prize for the highest performing student, and hands-on work on a live payment gateway.',
  },
];
