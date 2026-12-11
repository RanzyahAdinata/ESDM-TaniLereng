import { useState } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import AttributionFooter from './components/AttributionFooter.jsx';
import HomePage from './pages/HomePage.jsx';

export default function App() {
  const [lastUpdated, setLastUpdated] = useState(null);

  return (
    <BrowserRouter>
      <div className="flex min-h-screen flex-col bg-slate-50">
        <Navbar />
        <Routes>
          <Route path="/" element={<HomePage onTimestampUpdate={setLastUpdated} />} />
        </Routes>
        <AttributionFooter lastUpdated={lastUpdated} />
      </div>
    </BrowserRouter>
  );
}
