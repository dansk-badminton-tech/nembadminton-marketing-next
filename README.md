# Astro Starter Kit: Minimal

```sh
npm create astro@latest -- --template minimal
```

[![Open in StackBlitz](https://developer.stackblitz.com/img/open_in_stackblitz.svg)](https://stackblitz.com/github/withastro/astro/tree/latest/examples/minimal)
[![Open with CodeSandbox](https://assets.codesandbox.io/github/button-edit-lime.svg)](https://codesandbox.io/p/sandbox/github/withastro/astro/tree/latest/examples/minimal)
[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/withastro/astro?devcontainer_path=.devcontainer/minimal/devcontainer.json)

> 🧑‍🚀 **Seasoned astronaut?** Delete this file. Have fun!

## 🚀 Project Structure

Inside of your Astro project, you'll see the following folders and files:

```text
/
├── public/
├── src/
│   └── pages/
│       └── index.astro
└── package.json
```

Astro looks for `.astro` or `.md` files in the `src/pages/` directory. Each page is exposed as a route based on its file name.

There's nothing special about `src/components/`, but that's where we like to put any Astro/React/Vue/Svelte/Preact components.

Any static assets, like images, can be placed in the `public/` directory.

## 🧞 Commands

All commands are run from the root of the project, from a terminal:

| Command                   | Action                                           |
| :------------------------ | :----------------------------------------------- |
| `npm install`             | Installs dependencies                            |
| `npm run dev`             | Starts local dev server at `localhost:4321`      |
| `npm run build`           | Build your production site to `./dist/`          |
| `npm run preview`         | Preview your build locally, before deploying     |
| `npm run astro ...`       | Run CLI commands like `astro add`, `astro check` |
| `npm run astro -- --help` | Get help using the Astro CLI                     |

## Homepage browser checks

```sh
npm ci
npx playwright install chromium
npm run test:e2e
```

`npm run test:e2e` builds the static production site and starts its own local
Astro preview, then exercises the rendered homepage in desktop (1440 × 900) and
mobile (393 × 727) Chromium viewports. It never uses a development server or
reuses an existing preview. Use `PLAYWRIGHT_PORT` (default `4322`) when running
concurrent worktrees, for example:

```sh
PLAYWRIGHT_PORT=4323 npm run test:e2e
```

The shared homepage setup blocks third-party requests across the browser context,
including analytics and new-tab requests. App navigation is
verified using locally fulfilled destinations; tests do not contact the live app
or create accounts. Failure traces are in `test-results/`.

Pull requests run `homepage-checks` without production secrets or deployment.
Pushes to `main` must pass those same checks before the tested `dist/` artifact
can be deployed to the existing simply.com destination. Running tests locally
does not deploy anything.

Before preserving `dist/`, CI checks that its Apache routing config matches
`public/.htaccess` and rejects any other hidden paths. The scoped artifact includes
that hidden config; deployment verifies its checksum again after downloading,
before uploading files or switching the production symlink.

The tests check the approved text and links, the order of the sections, the
title, description and sharing image, and that the images really load. They also
check the recording's button, the club logos' button, the before/after switch
and the FAQ by keyboard and pointer, and that nothing moves by itself when
animations are turned off. They also check that the focused control is never covered,
and that turning a phone keeps the recording's place.

Automated checks do not establish product-claim accuracy or certify accessibility,
and they only run Chromium. Before shipping:

- Look through the whole page at both sizes, with animations on and off.
- Tab through the page and check that focus is always visible. Open and close the
  mobile menu with Enter/Space and Escape.
- Follow the section links and check that each heading is visible.
- Check on a real iPhone that the recording starts by itself.

## Shared look

Colours, type, links, buttons, outlines, corners and frames live in
`src/styles/global.css`, with a list at the top of the file. The width where phone
pictures and recordings give way to the desktop ones is named there and in
`src/breakpoint.ts`; change both together. Each section is one
component in `src/components/`, and `src/pages/index.astro` only lists them.

## 👀 Want to learn more?

Feel free to check [our documentation](https://docs.astro.build) or jump into our [Discord server](https://astro.build/chat).
