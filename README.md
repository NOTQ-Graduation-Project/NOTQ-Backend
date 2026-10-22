# NOTQ Backend

- Backend API for the NOTQ mobile application, built with Node.js and Express.js.
- Tech Stack
  - Node.js
  - Express.js
  - PostgreSQL (planned)
  - Prisma ORM (planned)
- Prerequisites
  - "Node.js" (https://nodejs.org/) (LTS version recommended)
  - npm (comes with Node.js)
  - Git
## Getting Started
1. Clone the Repository
    - `git clone https://github.com/NOTQ-Graduation-Project/NOTQ-Backend`
    - `cd notq-backend`
2. Install Dependencies
    - `npm install`
    - This installs the dependencies listed in "package.json".
3. Configure Environment Variables
    - Create a local ".env" file from the example:
   - `cp .env.example .env` 
    - Update the values in ".env" if needed.
    - Never commit your ".env" file or any secrets to Git.
4. Run the Development Server
    - `npm run dev`
5. Run the Production Server
    - `npm start`
## Project Structure

    src/
    ├── app.js
    ├── server.js
    ├── config/
    ├── db/
    ├── routes/
    ├── middleware/
    └── modules/
    tests/

## Development Guidelines
- Create a separate branch for each feature or task.
- Use meaningful commit messages.
- Open a Pull Request before merging changes into "main".
- Do not commit ".env", credentials, or other sensitive data.
- Keep the README updated as the project evolves.

## Current Status
- Project setup is in progress. API endpoints, database integration, authentication, and other features will be documented as they are implemented.