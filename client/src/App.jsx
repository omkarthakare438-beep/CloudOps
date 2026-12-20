import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';

const App = () => {
  const { user, loading } = useAuth();

  // Show sidebar only when auth is loaded and user is present
  // Navbar returns null when !user, so it's safe to render here
  const showNavbar = !loading;

  return (
    <div className="min-h-screen bg-gray-50">
      {showNavbar && <Navbar />}

      <Routes>
        <Route
          path="/"
          element={
            !loading && !user ? (
              <Navigate to="/login" replace />
            ) : !loading && user ? (
              <Navigate to="/dashboard" replace />
            ) : null}
        />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/dashboard"
          element={
            !loading && user ? <Dashboard /> : <Navigate to="/login" />
          }
        />
        {/* Protected routes for other resources - show when authenticated */}
        {user && (
          <>
            <Route path="/resources" element={<div className="p-8">Resources page</div>} />
            <Route path="/alerts" element={<div className="p-8">Alerts page</div>} />
            <Route path="/incidents" element={<div className="p-8">Incidents page</div>} />
          </>
        )}
        {/* Catch-all redirect to login when not authenticated */}
        <Route
          element={
            !loading && !user ? (
              <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <p className="text-gray-600">Sign in to continue</p>
              </div>
            ) : null}
        />
      </Routes>
    </div>
  );
};

export default App;
