import React from 'react';
import Navbar from './components/Navbar';
import ProfitROICalculator from './components/ProfitROICalculator';
import Footer from './components/Footer';
import './App.css';

function App() {
  React.useEffect(() => {
    document.title = 'Profit & ROI Calculator - Calculate Business Returns in Seconds | ROI Calculator Pro';
    
    // Update meta description
    let metaDescription = document.querySelector('meta[name="description"]');
    if (!metaDescription) {
      metaDescription = document.createElement('meta');
      metaDescription.setAttribute('name', 'description');
      document.head.appendChild(metaDescription);
    }
    metaDescription.setAttribute('content', 'Free online profit and ROI calculator. Calculate your business return on investment, profit margins, and financial metrics in seconds. No signup required.');
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-gray-900 transition-colors duration-200">
      <Navbar />
      <main className="flex-grow">
        <ProfitROICalculator />
      </main>
      <Footer />
    </div>
  );
}

export default App;
