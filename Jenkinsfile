pipeline {
    agent any

    stages {

        stage('Install') {
            steps {
                echo 'Installing dependencies...'
            }
        }

        stage('Build') {
            steps {
                echo 'Building application...'
            }
        }

        stage('Test') {
            steps {
                error('Unit Tests Failed!')
            }
        }

        stage('Deploy') {
            steps {
                echo 'Deploying application...'
            }
        }
    }
}