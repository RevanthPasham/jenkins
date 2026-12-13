# jenkins-learning

A React and TypeScript frontend with a TypeScript HTTP API backend, for learning
Jenkins pipelines.

## Run locally

```shell
npm install
npm ci --prefix backend
npm ci --prefix frontend
npm run dev
npm run build
npm test
```

`npm run dev` starts both applications and prints their URLs:

- Frontend: http://localhost:5173
- Backend: http://localhost:3000

The frontend requests `GET ${VITE_API_BASE_URL}/health`. Copy
`frontend/.env.example` to `frontend/.env` for local development; its `/api`
base URL uses Vite's proxy. Set `VITE_API_BASE_URL` to the backend API base URL
(including `/api`) when building for deployment.

Copy `backend/.env.example` to `backend/.env` and set `NODE_ENV` to `staging`
or `production` and `PORT` to the backend's listening port. Both values are
required; the backend logs an error and does not start if they are missing or
invalid. For local Vite development, set `frontend/.env`'s `PORT` to the same
port so the proxy can reach the backend. This API runs without a database.

Run `npm run build` before `npm start` to compile and start the backend.
Start either development process independently with `npm run dev:backend` and
`npm run dev:frontend`.

## Jenkins

The root `Jenkinsfile` checks out the repository, installs dependencies, builds,
and runs tests. Configure the Jenkins NodeJS tool with the name `Node20`. The
pipeline uses Windows `bat` steps.
