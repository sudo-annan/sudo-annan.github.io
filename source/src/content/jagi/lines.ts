/** What JAGI says when it opens, closes or gets stuck. */
export const hello =
  'Hello, I am JAGI. I am on Annan’s side, but everything I tell you is true. What would you like to know about him?';
export const unsure =
  'I am not sure, but you can definitely reach out to Annan. Would you like me to take you to his contact?';
/** Used when two questions in a row go past what JAGI knows. */
export const unsureAgain =
  'That one is beyond me too. Annan is the person to ask. Would you like me to take you to his contact?';
/** After a question about a project that goes deeper than JAGI does. */
export const partly = (what: string) =>
  `I do not have that detail about ${what}, but Annan does. Would you like me to take you to his contact?`;
/** After the last thing JAGI knows about something. */
export const spent = (what: string) =>
  `That is everything I have on ${what}. Annan can take it from here. Would you like me to take you to his contact?`;
/** "Is he ...?" with a word JAGI does not know. */
export const only =
  'I can only speak for his work, and there I rate him highly. For the rest, you can definitely reach out to Annan. Would you like me to take you to his contact?';
export const offer = 'Would you like me to take you to his contact?';
export const follow = 'Follow me.';
export const stay = 'No problem. Ask me something else whenever you like.';
export const starters = [
  'Is Annan worth hiring?',
  'What security work has he done?',
  'Which projects can I look at?',
  'How do I contact him?',
];
/** Offered once someone has asked a few questions. */
export const reach = 'Take me to his contact';
