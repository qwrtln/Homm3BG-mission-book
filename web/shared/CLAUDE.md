# web/shared/ — DOM-free logic

## What deploys

`web/shared/*.ts` is bundled into the app and its compiler worker by
`npm run build`, so a new module the app imports needs no deploy entry.
