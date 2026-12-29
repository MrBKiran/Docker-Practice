## 1
Two files: `Dockerfile` and `.dockerignore`. Start simple, get a page on port 8080, then add one requirement at a time.
## 2
Copy `package.json` and `package-lock.json` first, run `npm ci --omit=dev`, then copy the rest.
## 3
`node:24-alpine` already has a user called `node`. Use `USER node` near the end. For the clean stop, start Node directly: `CMD ["node", "server.js"]`.
