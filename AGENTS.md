# Kokonut UI

Kokonut UI is available to this project through the Codex MCP server at
https://kokonutui.com/mcp.

This repository now uses the Next.js App Router for the product UI. Do not add
Kokonut components just to decorate the interface; use them only when a
specific interaction improves the deal workflow.

If this project is migrated to React or Next.js:

- Add the `@kokonutui` registry to `components.json`:
  `https://kokonutui.com/r/{name}.json`
- Install components with `npx shadcn@latest add @kokonutui/<name>` rather
  than pasting source from the docs.
- Check https://kokonutui.com/llms.txt before building animated or interactive
  UI from scratch.
