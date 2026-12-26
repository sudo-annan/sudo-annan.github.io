# sudo-annan.github.io

The portfolio of Mohammed Annan, laid out as one building. The reception leads to a server room with his projects, a
conference room with his articles, and his own room with his experience, certificates, skills and contact details. JAGI,
a small robot, drives around and answers questions about him.

Live at https://sudo-annan.github.io/

![The reception, with doors to Projects, About me and Blog](media/share.jpg)

## How it is put together

| Folder or file         | What it is                                                                   |
| ---------------------- | ---------------------------------------------------------------------------- |
| `index.html`, `assets` | The finished page. GitHub Pages serves these. They are built, so do not edit them |
| `media`                | Pictures of the rooms, short films, the typeface and JAGI's model            |
| `source`               | Everything you edit: the words, the code and the tests                       |
| `404.html`             | Shown for addresses that do not exist                                        |

- The rooms were modelled and rendered in Blender. The page moves between the pictures and plays a short film where the
  camera walks.
- The portrait and JAGI are drawn live with WebGL 2. Without it, or with reduced motion switched on, the page shows still
  pictures and the same text.
- All the text is written into `index.html` when the page is built, so it can be read without scripts.
- It is TypeScript without a framework. Nothing from another website is loaded, and there is no tracking.
- The page carries a content security policy that only lets it talk to its own address.

## Run it

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
cd source
npm install
npm run dev
```

Open the address it prints. The page reloads when you save a file.

## Change the words

The text is in `source/src/content`, one file per subject.

| File            | Holds                                                        |
| --------------- | ------------------------------------------------------------ |
| `profile.ts`    | Name, introduction, contact details and the big robot        |
| `experience.ts` | Jobs, newest first. Add or remove as many as you like        |
| `education.ts`  | The six certificates on the shelf                            |
| `skills.ts`     | The twelve drawers                                           |
| `projects.ts`   | The seven towers                                             |
| `posts.ts`      | Articles, with links to Medium. Add or remove as many as you like |
| `jagi/`         | Everything JAGI knows and thinks                             |

The names on the towers, the drawers and the certificates are part of the rendered pictures. You can change what they
say when they open, but a new tower or drawer also needs new pictures in `media/img`, and its place in
`source/src/scene/geometry.json`.

## Teach JAGI

JAGI has no AI model and no server. It compares the words of a question with the files in `source/src/content/jagi`, and
puts a reply together from the facts that fit.

| File          | Holds                                                                                          |
| ------------- | ---------------------------------------------------------------------------------------------- |
| `answers.ts`  | Direct answers. Add a few example questions and one reply                                      |
| `opinions.ts` | What JAGI thinks of Annan, and the facts that back it up                                       |
| `subjects.ts` | Jobs and projects, with deeper facts for "tell me more"                                        |
| `tools.ts`    | Tools he has used and where, and tools he has not used, with the closest thing he has done     |
| `lines.ts`    | How JAGI says hello, gets stuck and offers the contact page                                    |
| `private.ts`  | Words that always send a question to Annan                                                     |

Two rules keep it trustworthy:

1. Only add what is true. JAGI may be biased, but it may not invent.
2. Everything in these files is public. Leave out anything you would not print on the page.

A question with a word JAGI does not know is never guessed at. It goes to Annan. After a change, run `npm test`, which
puts more than 450 questions to JAGI. New questions go in `source/test/questions.ts`.

## Publish a change

```bash
cd source
npm run build
cd ..
git add -A
git commit -m "Describe the change"
git push
```

The build checks the code, puts the test questions to JAGI, and copies the finished page to the top of the repository.
GitHub Pages must be set to deploy from the `master` branch and the root folder (Settings, then Pages). There is no other
build step on GitHub.

## Credits

The typeface is [Archivo](https://github.com/Omnibus-Type/Archivo) by the Archivo Project Authors, under the SIL Open
Font License 1.1. The licence is in `media/font/LICENSE.txt`.
