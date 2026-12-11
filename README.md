# Totally Not A Virus

`Totally Not A Virus` is a PHP, Vue.js and TypeScript game project developed for a
school assignment.

## Development

The recommended environment is the provided VS Code dev container.

```bash
npm install
npm run check
```

The PHP application is served from `php_root/`. TypeScript entity code is located
in `src/backend/entities/`; Jest tests are located in `testing/`.


## Quality checks

Run the complete local quality suite with:

```bash
npm run check
```

This checks JavaScript and TypeScript with ESLint, PHP syntax, Markdown, CSS,
spelling, formatting, types and tests.

## Git workflow

Create a dedicated branch for every issue using `feat/`, `fix/` or `change/`.
Branch, issue and pull request names should remain aligned. Commit messages
should use a short imperative sentence beginning with a capital letter.

Example:

```text
feat/Add-main-menu

Add Main Menu
```
