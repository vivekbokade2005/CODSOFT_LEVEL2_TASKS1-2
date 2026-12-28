# QuizMaster — CodSoft Level 2 Task 2

Responsive online quiz maker built with HTML, CSS and JavaScript.

## Features
- Home page with create/take quiz actions
- User registration and login
- Create quizzes with title, description and category
- Add multiple questions with four multiple-choice options
- Select the correct answer while creating each question
- Browse, search and filter quizzes
- Take quizzes one question at a time with a progress bar
- Immediate score, percentage and correct-answer review
- Dashboard with created quizzes, attempts and average score
- Delete quizzes created by the signed-in user
- Responsive mobile and desktop design
- Two sample quizzes included

## Run it
1. Extract the ZIP file.
2. Open the folder in VS Code.
3. Open `index.html` in your browser, or use the VS Code Live Server extension and click **Go Live**.
4. Register an account, create a quiz, publish it, then take it.

No Node.js, database, or API setup is required.

## Important limitation
This is a front-end demonstration. Accounts, quiz data and attempts are stored in the browser's LocalStorage. It demonstrates the requested workflow locally, but it is not production-grade authentication or a shared online database. For a real multi-user service, add a backend, password hashing and a database.

## Demo checklist
- Register and log in
- Create a quiz with at least three questions
- Publish and locate it in Explore Quizzes
- Take the quiz and submit answers
- Show the score and correct-answer review
- Open Dashboard to show created quizzes and attempts
- Test search, category filter and mobile layout
