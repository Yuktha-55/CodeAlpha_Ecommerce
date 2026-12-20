# HardwareHub

HardwareHub is a small hardware e-commerce app with product browsing, search, cart, user login, and order management.

## Requirements

- Node.js 22 or newer
- npm

## Run locally

```powershell
npm install
npm start
```

Open <http://localhost:3000>.

The server creates and uses `store.db` in the project folder. Default product data is added automatically.

## Project structure

- `server.js` - Express server, authentication, and SQLite database
- `public/index.html` - Main page
- `public/app.js` - Frontend routing and API calls
- `public/style.css` - Application styles
