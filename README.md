# jenkins-learning

The MERN application is organized as one web frontend, a nested admin frontend,
and one backend API. The original source project remains in `MERN/`.

## Run locally

Install dependencies:

```shell
npm ci --prefix frontend
npm ci --prefix frontend/admin
npm ci --prefix backend
```

Run `npm run dev` in separate terminals from `frontend/`, `frontend/admin/`,
and `backend/`. The web frontend, admin frontend, and API default to ports
5173, 5174, and 4000. The backend exposes `GET /api/health`; database-backed
operations require `DATABASE_URL`.

Both frontends use `VITE_API_URL` as the API base URL (including `/api`), and
default to `http://localhost:4000/api` for local development.

## Jenkins

The root `Jenkinsfile` is retained from the Jenkins learning project and may
need adjustment for the new project layout. Configure the Jenkins NodeJS tool
with the name `Node20`. The pipeline uses Windows `bat` steps.
