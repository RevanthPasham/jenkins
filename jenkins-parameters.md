pipeline {
    agent any

    parameters {
        choice(
            name: 'ENVIRONMENT',
            choices: ['DEV', 'QA', 'PROD'],
            description: 'Select Environment'
        )
    }

    stages {

        stage('Generate Build File') {
            steps {
                bat '''
                echo Environment: %ENVIRONMENT% > build-info.txt
                echo Build Number: %BUILD_NUMBER% >> build-info.txt
                '''
            }
        }

        stage('Display File') {
            steps {
                bat 'type build-info.txt'
            }
        }
    }

    post {
        success {
            archiveArtifacts artifacts: 'build-info.txt'
            echo 'Artifact Archived Successfully'
        }
    }
}