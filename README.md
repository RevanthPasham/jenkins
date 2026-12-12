# jenkins-learning

A React and TypeScript frontend with a TypeScript HTTP API backend, for learning
Jenkins pipelines.

## Run locally

```shell
npm install
npm run dev
npm run build
npm test
```

`npm run dev` starts both applications and prints their URLs:

- Frontend: http://localhost:5173
- Backend: http://localhost:3000

The frontend requests `GET /api/health`; Vite proxies it to the backend. This
API runs without a database. Set the `PORT` environment variable to change the
backend port.

Run `npm run build` before `npm start` to compile and start the backend.
Start either development process independently with `npm run dev:backend` and
`npm run dev:frontend`.

## Jenkins

The root `Jenkinsfile` checks out the repository, installs dependencies, builds,
and runs tests. Configure the Jenkins NodeJS tool with the name `Node20`. The
pipeline uses Windows `bat` steps.
