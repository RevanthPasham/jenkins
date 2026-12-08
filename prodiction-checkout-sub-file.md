
pipeline {
    agent any

    tools {
        nodejs 'Node20'
    }

    options {
        timestamps()
        disableConcurrentBuilds()
        skipDefaultCheckout(true)
    }

    environment {
        AWS_REGION       = 'ap-south-1'

        // Replace with your AWS account ID
        ECR_REGISTRY     = '123456789012.dkr.ecr.ap-south-1.amazonaws.com'

        ECR_REPOSITORY   = 'my-node-app'

        STAGING_CLUSTER  = 'my-staging-cluster'
        STAGING_SERVICE  = 'my-staging-service'

        PROD_CLUSTER     = 'my-production-cluster'
        PROD_SERVICE     = 'my-production-service'

        DOCKER_BUILDKIT  = '1'
    }

    stages {

        // 1. Checkout
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        // 2. Install dependencies
        stage('Install Dependencies') {
            steps {
                bat 'npm ci'
            }
        }

        // 3. Code quality
        stage('Lint') {
            steps {
                bat 'npm run lint'
            }
        }

        // 4. Automated tests
        stage('Test') {
            steps {
                bat 'npm run test:ci'
            }
        }

        // 5. Build application
        stage('Build') {
            steps {
                bat 'npm run build'
            }
        }

        // 6. Generate Docker image
        stage('Docker Build') {
            steps {
                script {
                    env.IMAGE_TAG = bat(
                        returnStdout: true,
                        script: '@git rev-parse --short=12 HEAD'
                    ).trim()

                    env.IMAGE_NAME =
                        "${ECR_REGISTRY}/${ECR_REPOSITORY}:${IMAGE_TAG}"
                }

                bat 'docker build -t %IMAGE_NAME% .'
            }
        }

        // 7. Push Docker image to AWS ECR
        stage('Push to ECR') {
            steps {
                withCredentials([
                    usernamePassword(
                        credentialsId: 'aws-credentials',
                        usernameVariable: 'AWS_ACCESS_KEY_ID',
                        passwordVariable: 'AWS_SECRET_ACCESS_KEY'
                    )
                ]) {
                    bat '''
                        aws ecr get-login-password --region %AWS_REGION% | docker login --username AWS --password-stdin %ECR_REGISTRY%

                        docker push %IMAGE_NAME%
                    '''
                }
            }
        }

        // 8. Deploy to Staging
        stage('Deploy Staging') {
            when {
                branch 'develop'
            }

            steps {
                withCredentials([
                    usernamePassword(
                        credentialsId: 'aws-credentials',
                        usernameVariable: 'AWS_ACCESS_KEY_ID',
                        passwordVariable: 'AWS_SECRET_ACCESS_KEY'
                    )
                ]) {
                    bat '''
                        aws ecs update-service --region %AWS_REGION% --cluster %STAGING_CLUSTER% --service %STAGING_SERVICE% --force-new-deployment

                        aws ecs wait services-stable --region %AWS_REGION% --cluster %STAGING_CLUSTER% --services %STAGING_SERVICE%
                    '''
                }
            }
        }

        // 9. Production approval
        stage('Production Approval') {
            when {
                branch 'main'
            }

            steps {
                input message: 'Deploy this version to PRODUCTION?',
                      ok: 'Approve Production Deployment'
            }
        }

        // 10. Deploy to Production
        stage('Deploy Production') {
            when {
                branch 'main'
            }

            steps {
                withCredentials([
                    usernamePassword(
                        credentialsId: 'aws-credentials',
                        usernameVariable: 'AWS_ACCESS_KEY_ID',
                        passwordVariable: 'AWS_SECRET_ACCESS_KEY'
                    )
                ]) {
                    bat '''
                        aws ecs update-service --region %AWS_REGION% --cluster %PROD_CLUSTER% --service %PROD_SERVICE% --force-new-deployment

                        aws ecs wait services-stable --region %AWS_REGION% --cluster %PROD_CLUSTER% --services %PROD_SERVICE%
                    '''
                }
            }
        }
    }

    post {
        success {
            echo 'CI/CD Pipeline completed successfully!'
        }

        failure {
            echo 'Pipeline failed. Check the failed stage.'
        }

        always {
            echo 'Pipeline execution finished.'
        }
    }
}
