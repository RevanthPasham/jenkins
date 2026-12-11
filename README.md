# jenkins-learning

A minimal Node.js project for learning Jenkins pipelines. The app exports an
`add` function and includes a Jest test.

## Run locally

```shell
npm install
npm run dev
npm start
npm run build
npm test
```

The app listens on port `3000` by default. Set the `PORT` environment
variable to use a different port.

## Jenkins

The root `Jenkinsfile` checks out the repository, installs dependencies, builds,
and runs tests. Configure the Jenkins NodeJS tool with the name `Node20`. The
pipeline uses Windows `bat` steps.
