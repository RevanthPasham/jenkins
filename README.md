# jenkins-learning

A minimal Node.js project for learning Jenkins pipelines. The app exports an
`add` function and includes a Jest test.

## Run locally

```shell
npm install
npm start
npm run build
npm test
```

## Jenkins

The root `Jenkinsfile` checks out the repository, installs dependencies, builds,
and runs tests. Configure the Jenkins NodeJS tool with the name `Node20`. The
pipeline uses Windows `bat` steps.
