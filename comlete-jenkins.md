
pipeline {
    agent any

    // Global environment variables
    environment {
        REGISTRY  = 'docker.io'
        IMAGE_NAME = 'yourdockerhubusername/nodejs-app'
    }

    options {
        timestamps()
        disableConcurrentBuilds()
        
        buildDiscarder(logRotator(
    numToKeepStr: '10',
    daysToKeepStr: '30',
    artifactNumToKeepStr: '5',
    artifactDaysToKeepStr: '15'
))
    }

    stages {

        // 1. CHECKOUT
        stage('Checkout') {
            steps {
                checkout scm

                script {
                    env.IMAGE_TAG =
                        "${BUILD_NUMBER}-${GIT_COMMIT.take(7)}"

                    env.IMAGE =
                        "${REGISTRY}/${IMAGE_NAME}:${IMAGE_TAG}"
                }

                echo "Building image: ${IMAGE}"
                echo "Branch: ${BRANCH_NAME}"
            }
        }

        // 2. INSTALL DEPENDENCIES
        stage('Install Dependencies') {
            steps {
                sh 'npm ci'
            }
        }

        // 3. CODE QUALITY
        stage('Code Quality') {
            steps {
                sh 'npm run lint'
            }
        }

        // 4. UNIT TESTING
        stage('Unit Tests') {
            steps {
                sh 'npm test'
            }
        }

        // 5. BUILD APPLICATION
        stage('Build') {
            steps {
                sh 'npm run build'
            }
        }

        // 6. DOCKER BUILD
        stage('Docker Build') {
            steps {
                sh """
                    docker build \
                    -t ${IMAGE} .
                """
            }
        }

        // 7. DOCKER PUSH
        stage('Docker Push') {
            steps {
                withCredentials([
                    usernamePassword(
                        credentialsId: 'dockerhub-credentials',
                        usernameVariable: 'DOCKER_USER',
                        passwordVariable: 'DOCKER_PASSWORD'
                    )
                ]) {
                    sh '''
                        echo "$DOCKER_PASSWORD" |
                        docker login -u "$DOCKER_USER" \
                        --password-stdin

                        docker push "$IMAGE"

                        docker logout
                    '''
                }
            }
        }

        // 8. STAGING DEPLOYMENT
        stage('Deploy to Staging') {

            when {
                branch 'staging'
            }

            steps {
                sshagent(
                    credentials: ['staging-server-ssh']
                ) {
                    sh '''
                        ssh deploy@STAGING_SERVER_IP "
                            cd /opt/nodeapp &&
                            export IMAGE='$IMAGE' &&
                            docker compose pull &&
                            docker compose up -d
                        "
                    '''
                }
            }
        }

        // 9. PRODUCTION APPROVAL
        stage('Production Approval') {

            when {
                branch 'production'
            }

            steps {
                input message: 'Deploy to PRODUCTION?',
                      ok: 'Approve Deployment'
            }
        }

        // 10. PRODUCTION DEPLOYMENT
        stage('Deploy to Production') {

            when {
                branch 'production'
            }

            steps {
                sshagent(
                    credentials: ['production-server-ssh']
                ) {
                    sh '''
                        ssh deploy@PRODUCTION_SERVER_IP "
                            cd /opt/nodeapp &&
                            export IMAGE='$IMAGE' &&
                            docker compose pull &&
                            docker compose up -d
                        "
                    '''
                }
            }
        }
    }

    // 11. POST BUILD ACTIONS
    post {
        success {
            echo 'Pipeline completed successfully!'
        }

        failure {
            echo 'Pipeline failed. Check Jenkins logs.'
        }

        always {
            cleanWs()
        }
    }
}
