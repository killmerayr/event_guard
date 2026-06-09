# React SPA - Event Security Management System

## Overview

This is a React Single Page Application (SPA) for the Event Security Management System. It provides user authentication, profile management, and displays event/venue data from the backend API.

## Architecture

### Components

- **Navigation** (`src/components/Navigation.jsx`): Top navigation bar with user info and logout
- **ProtectedRoute** (`src/components/ProtectedRoute.jsx`): Wrapper for routes requiring authentication

### Pages

- **Login** (`src/pages/Login.jsx`): User authentication page
- **Register** (`src/pages/Register.jsx`): New user registration with position and access level selection
- **Dashboard** (`src/pages/Dashboard.jsx`): Main dashboard showing events and venues statistics
- **Profile** (`src/pages/Profile.jsx`): User profile management and password change

### Services & Context

- **api.js** (`src/services/api.js`): Axios HTTP client with JWT token management
  - Automatic token injection in request headers
  - Automatic redirect to login on token expiration (401)
  - Organized endpoint groups: authAPI, venuesAPI, eventsAPI, visitorsAPI, referenceAPI

- **AuthContext** (`src/context/AuthContext.jsx`): React Context for authentication state
  - Manages user state, login/logout, profile updates
  - Provides `useAuth` hook for component usage

## Installation & Setup

### Prerequisites
- Node.js 16+ and npm
- Backend API running on `http://localhost:3000/api/v1`

### Install Dependencies

```bash
cd client
npm install
```

### Environment Configuration

Create `.env` file in the client directory:

```env
VITE_API_URL=http://localhost:3000/api/v1
```

### Start Development Server

```bash
npm run dev
```

The application will be available at `http://localhost:5173`

## Routing

- `/login` - Login page (public)
- `/register` - Registration page (public)
- `/dashboard` - Main dashboard (protected)
- `/profile` - User profile management (protected)
- `/` - Redirects to `/dashboard` if authenticated, else to `/login`

## Authentication Flow

1. **Register**: User creates account with surname, name, email, login, password, position, and access level
2. **Login**: User authenticates with login and password
3. **Token Storage**: JWT tokens (access & refresh) are stored in localStorage
4. **Protected Routes**: Routes checking `isAuthenticated` from AuthContext
5. **Token Refresh**: Automatic redirect to login on 401 response
6. **Logout**: Clears tokens from localStorage and redirects to login

## API Integration

### Axios Configuration

The Axios client automatically:
- Sets `baseURL` to API endpoint from `.env`
- Injects Bearer token from localStorage in Authorization header
- Handles 401 responses by clearing tokens and redirecting to login

### Example API Usage

```javascript
import { useAuth } from '../context/AuthContext';
import { venuesAPI } from '../services/api';

function MyComponent() {
  const { user } = useAuth();
  const [venues, setVenues] = useState([]);

  useEffect(() => {
    venuesAPI.getAll()
      .then(res => setVenues(res.data.data))
      .catch(err => console.error('Failed to load venues'));
  }, []);

  return <div>Venues: {venues.length}</div>;
}
```

## API Endpoints Used

### Authentication
- `POST /auth/register` - Register new user
- `POST /auth/login` - User login
- `POST /auth/refresh-token` - Get new access token
- `GET /auth/profile` - Get user profile
- `PUT /auth/profile` - Update profile
- `POST /auth/change-password` - Change password

### Data
- `GET /venues` - List all venues
- `GET /events` - List all events
- `GET /visitors` - List all visitors
- `GET /event-types`, `/threat-levels`, `/positions`, etc. - Reference data

## Styling

Responsive CSS modules in `src/styles/`:
- `index.css` - Global styles and utilities
- `navigation.css` - Navigation bar styling
- `auth.css` - Login/Register page styling
- `dashboard.css` - Dashboard layout and statistics
- `profile.css` - Profile and form styling

All styles support dark colors, shadows, responsive design, and form interactions.

## Features

- ✅ User Registration & Login with JWT
- ✅ Protected Routes (require authentication)
- ✅ User Profile Management
- ✅ Password Change
- ✅ Dashboard with Statistics
- ✅ Responsive Design
- ✅ Automatic Token Management
- ✅ Error Handling & Loading States
- ✅ Reference Data Loading

## Development

### Adding New Pages

1. Create component in `src/pages/YourPage.jsx`
2. Import in `src/App.jsx`
3. Add route in Router
4. Use ProtectedRoute wrapper if authentication required
5. Use `useAuth()` hook to access user state

### Adding New API Endpoints

1. Add endpoint function in `src/services/api.js`
2. Export as part of appropriate API object (authAPI, venuesAPI, etc.)
3. Use in components via import and call within hooks

## Build for Production

```bash
npm run build
```

Creates optimized build in `dist/` directory.

## Troubleshooting

### API Connection Issues
- Ensure backend is running on `http://localhost:3000`
- Check `.env` file has correct `VITE_API_URL`
- Check browser console for CORS errors

### Login/Token Issues
- Clear localStorage: `localStorage.clear()` in browser console
- Check if backend is returning valid JWT tokens
- Verify JWT_SECRET matches between frontend and backend

### Page Not Loading
- Check React Router configuration in `App.jsx`
- Verify component is properly exported
- Check browser console for JavaScript errors

## Technologies Used

- **React** 18+ - UI framework
- **Vite** 8 - Build tool and dev server
- **React Router DOM** 6 - Client-side routing
- **Axios** - HTTP client
- **CSS** 3 - Styling (no external CSS framework)

## Project Structure

```
client/
├── src/
│   ├── pages/          # Page components
│   ├── components/     # Reusable components
│   ├── services/       # API service layer
│   ├── context/        # React Context
│   ├── styles/         # CSS stylesheets
│   ├── App.jsx         # Main app component with routing
│   └── main.jsx        # React entry point
├── .env                # Environment variables
├── vite.config.js      # Vite configuration
└── package.json        # Dependencies
```

## Notes

- All API requests must be to the same origin (`http://localhost:3000`) for local development
- JWT tokens are stored in localStorage for persistence across page refreshes
- The app redirects unauthenticated users attempting protected routes to login
- All form submissions include loading states and error messages
