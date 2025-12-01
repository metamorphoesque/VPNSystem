import React from 'react';
import VPNDashboard from './components/VPNDashboard';
import LoginPage from "./components/LoginPage";

function App() {
  // Bypass authentication - go straight to dashboard
  return <VPNDashboard />;
}

export default App;