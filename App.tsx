import React, { useState, useEffect } from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Syllabus } from './pages/Syllabus';
import { MockTests } from './pages/MockTests';
//import { Assistant } from './pages/Assistant';
import { User, UserData } from './types';
import { api } from './services/api';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      try {
        const storedUser = localStorage.getItem('bankprep_current_user');
        if (storedUser) {
          const u = JSON.parse(storedUser);
          setUser(u);
          // Fetch fresh data from backend
          const data = await api.data.getUserData();
          setUserData(data);
        }
      } catch (e) {
        console.error("Failed to fetch user data", e);
        // If invalid token, maybe logout?
        // handleLogout();
      } finally {
        setLoading(false);
      }
    }
    init();
  }, []);

  const handleLogin = async (u: User) => {
    setUser(u);
    localStorage.setItem('bankprep_current_user', JSON.stringify(u));
    // When logging in (from Login page), we assume the token is valid, so fetch data
    try {
      const data = await api.data.getUserData();
      setUserData(data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleLogout = () => {
    setUser(null);
    setUserData(null);
    localStorage.removeItem('bankprep_current_user');
  };

  const handleDataUpdate = (newData: UserData) => {
    setUserData(newData);
    // storage is already updated inside component calls usually, 
    // but React state needs to reflect it for re-renders.
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-slate-100">Loading...</div>;

  if (!user || !userData) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <Router>
      <Layout user={user} onLogout={handleLogout}>
        <Routes>
          <Route path="/" element={<Dashboard data={userData} />} />
          <Route path="/syllabus" element={<Syllabus data={userData} onUpdate={handleDataUpdate} />} />
          <Route path="/tests" element={<MockTests data={userData} onUpdate={handleDataUpdate} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </Router>
  );
};

export default App;