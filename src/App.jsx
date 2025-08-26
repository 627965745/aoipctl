import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import RouteMonitor from './components/RouteMonitor';
import './App.css';

function App() {
  return (
    <Router basename={__ROUTER_BASENAME__}>
      <Routes>
        {/* New Dynamic Route Monitor */}
        <Route path="/" element={<RouteMonitor />} />
        
        {/* Redirect any other paths to root */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
