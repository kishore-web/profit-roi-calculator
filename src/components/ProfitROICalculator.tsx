import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

interface CalculatorData {
  investment: string;
  revenue: string;
  expenses: string;
}

interface Results {
  profit: number;
  roi: number;
  profitMargin: number;
}

type Currency = '₹' | '$' | '€' | '£';
type ViewMode = 'single' | 'compare';

interface CurrencyConfig {
  symbol: Currency;
  code: string;
  locale: string;
}

interface ProjectData {
  name: string;
  data: CalculatorData;
  results: Results;
}

const ProfitROICalculator: React.FC = () => {
  const resultsRef = useRef<HTMLDivElement>(null);
  
  const [data, setData] = useState<CalculatorData>({
    investment: '',
    revenue: '',
    expenses: ''
  });

  const [results, setResults] = useState<Results>({
    profit: 0,
    roi: 0,
    profitMargin: 0
  });

  const [animatedResults, setAnimatedResults] = useState<Results>({
    profit: 0,
    roi: 0,
    profitMargin: 0
  });

  const [selectedCurrency, setSelectedCurrency] = useState<Currency>('₹');
  const [chartView, setChartView] = useState<'bar' | 'pie'>('bar');
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('single');
  
  // Compare projects state
  const [project1, setProject1] = useState<ProjectData>({
    name: 'Project A',
    data: { investment: '', revenue: '', expenses: '' },
    results: { profit: 0, roi: 0, profitMargin: 0 }
  });
  
  const [project2, setProject2] = useState<ProjectData>({
    name: 'Project B',
    data: { investment: '', revenue: '', expenses: '' },
    results: { profit: 0, roi: 0, profitMargin: 0 }
  });

  const currencies: Record<Currency, CurrencyConfig> = {
    '₹': { symbol: '₹', code: 'INR', locale: 'en-IN' },
    '$': { symbol: '$', code: 'USD', locale: 'en-US' },
    '€': { symbol: '€', code: 'EUR', locale: 'de-DE' },
    '£': { symbol: '£', code: 'GBP', locale: 'en-GB' }
  };

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  useEffect(() => {
    const investment = parseFloat(data.investment) || 0;
    const revenue = parseFloat(data.revenue) || 0;
    const expenses = parseFloat(data.expenses) || 0;

    const profit = revenue - (investment + expenses);
    const roi = investment > 0 ? (profit / investment) * 100 : 0;
    const profitMargin = revenue > 0 ? (profit / revenue) * 100 : 0;

    setResults({ profit, roi, profitMargin });
  }, [data]);

  useEffect(() => {
    const duration = 1000;
    const steps = 60;
    const increment = {
      profit: results.profit / steps,
      roi: results.roi / steps,
      profitMargin: results.profitMargin / steps
    };

    let currentStep = 0;
    const timer = setInterval(() => {
      currentStep++;
      setAnimatedResults({
        profit: Math.min(increment.profit * currentStep, results.profit),
        roi: Math.min(increment.roi * currentStep, results.roi),
        profitMargin: Math.min(increment.profitMargin * currentStep, results.profitMargin)
      });

      if (currentStep >= steps) {
        clearInterval(timer);
      }
    }, duration / steps);

    return () => clearInterval(timer);
  }, [results]);

  const handleInputChange = (field: keyof CalculatorData) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    if (value === '' || /^\d*\.?\d*$/.test(value)) {
      setData(prev => ({ ...prev, [field]: value }));
    }
  };

  const handleReset = () => {
    setData({
      investment: '',
      revenue: '',
      expenses: ''
    });
    setResults({
      profit: 0,
      roi: 0,
      profitMargin: 0
    });
    setAnimatedResults({
      profit: 0,
      roi: 0,
      profitMargin: 0
    });
  };

  const formatCurrency = (value: number) => {
    const config = currencies[selectedCurrency];
    return new Intl.NumberFormat(config.locale, {
      style: 'currency',
      currency: config.code,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  };

  const formatPercentage = (value: number) => {
    return `${value.toFixed(2)}%`;
  };

  const calculateResults = (data: CalculatorData): Results => {
    const investment = parseFloat(data.investment) || 0;
    const revenue = parseFloat(data.revenue) || 0;
    const expenses = parseFloat(data.expenses) || 0;

    const profit = revenue - (investment + expenses);
    const roi = investment > 0 ? (profit / investment) * 100 : 0;
    const profitMargin = revenue > 0 ? (profit / revenue) * 100 : 0;

    return { profit, roi, profitMargin };
  };

  const updateProjectData = (projectNumber: 1 | 2, field: keyof CalculatorData, value: string) => {
    // Validate input value (allow only numbers and decimal points)
    if (value === '' || /^\d*\.?\d*$/.test(value)) {
      if (projectNumber === 1) {
        const newData = { ...project1.data, [field]: value };
        const newResults = calculateResults(newData);
        setProject1({ ...project1, data: newData, results: newResults });
      } else {
        const newData = { ...project2.data, [field]: value };
        const newResults = calculateResults(newData);
        setProject2({ ...project2, data: newData, results: newResults });
      }
    }
  };

  const ShimmerLoader = () => (
    <div className="animate-pulse">
      <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded w-3/4 mb-2"></div>
      <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded w-1/2 mb-2"></div>
      <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded w-2/3"></div>
    </div>
  );

  const downloadPDF = async () => {
    if (resultsRef.current) {
      // First, capture the chart if it exists
      let chartImageData = '';
      const chartElement = document.querySelector('.recharts-wrapper') as HTMLElement;
      
      if (chartElement) {
        try {
          const chartCanvas = await html2canvas(chartElement, {
            scale: 2,
            backgroundColor: '#ffffff',
            useCORS: true,
            allowTaint: true
          });
          chartImageData = chartCanvas.toDataURL('image/png');
        } catch (error) {
          console.warn('Could not capture chart:', error);
        }
      }
      
      // Create a temporary container for the professional report
      const reportContainer = document.createElement('div');
      reportContainer.style.position = 'absolute';
      reportContainer.style.left = '-9999px';
      reportContainer.style.top = '0';
      reportContainer.style.width = '794px'; // A4 width in pixels at 96 DPI
      reportContainer.style.backgroundColor = 'white';
      reportContainer.style.padding = '40px';
      reportContainer.style.fontFamily = 'Arial, sans-serif';
      
      // Build professional report HTML
      const currentDate = new Date().toLocaleDateString();
      const chartSection = chartImageData ? `
        <div style="margin-bottom: 30px;">
          <h2 style="color: #333; font-size: 20px; margin-bottom: 15px; border-bottom: 2px solid #667eea; padding-bottom: 5px;">Visual Analysis</h2>
          <div style="text-align: center; background: #f8f9fa; padding: 20px; border-radius: 8px;">
            <img src="${chartImageData}" style="max-width: 100%; height: auto; border-radius: 4px;" alt="Financial Analysis Chart" />
            <p style="margin: 10px 0 0 0; color: #6c757d; font-size: 12px; font-style: italic;">${chartView === 'bar' ? 'Bar Chart' : 'Pie Chart'} - Financial Comparison</p>
          </div>
        </div>
      ` : '';
      
      const reportHTML = `
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; border-radius: 10px; margin-bottom: 30px; text-align: center;">
          <h1 style="margin: 0; font-size: 28px; font-weight: bold;">ROI Calculator Pro</h1>
          <p style="margin: 10px 0 0 0; font-size: 16px; opacity: 0.9;">Professional ROI Analysis Report</p>
          <p style="margin: 5px 0 0 0; font-size: 14px; opacity: 0.8;">Generated on ${currentDate}</p>
        </div>
        
        <div style="margin-bottom: 30px;">
          <h2 style="color: #333; font-size: 20px; margin-bottom: 15px; border-bottom: 2px solid #667eea; padding-bottom: 5px;">Executive Summary</h2>
          <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 20px;">
            <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; border-left: 4px solid #28a745;">
              <h3 style="margin: 0 0 10px 0; color: #666; font-size: 14px;">NET PROFIT</h3>
              <p style="margin: 0; font-size: 24px; font-weight: bold; color: ${results.profit >= 0 ? '#28a745' : '#dc3545'};">
                ${formatCurrency(results.profit)}
              </p>
            </div>
            <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; border-left: 4px solid #007bff;">
              <h3 style="margin: 0 0 10px 0; color: #666; font-size: 14px;">RETURN ON INVESTMENT</h3>
              <p style="margin: 0; font-size: 24px; font-weight: bold; color: ${results.roi >= 0 ? '#28a745' : '#dc3545'};">
                ${formatPercentage(results.roi)}
              </p>
            </div>
            <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; border-left: 4px solid #ffc107;">
              <h3 style="margin: 0 0 10px 0; color: #666; font-size: 14px;">PROFIT MARGIN</h3>
              <p style="margin: 0; font-size: 24px; font-weight: bold; color: ${results.profitMargin >= 0 ? '#28a745' : '#dc3545'};">
                ${formatPercentage(results.profitMargin)}
              </p>
            </div>
          </div>
        </div>
        
        ${chartSection}
        
        <div style="margin-bottom: 30px;">
          <h2 style="color: #333; font-size: 20px; margin-bottom: 15px; border-bottom: 2px solid #667eea; padding-bottom: 5px;">Financial Details</h2>
          <table style="width: 100%; border-collapse: collapse;">
            <tr style="background: #f8f9fa;">
              <th style="padding: 12px; text-align: left; border: 1px solid #dee2e6; color: #495057;">Parameter</th>
              <th style="padding: 12px; text-align: right; border: 1px solid #dee2e6; color: #495057;">Amount</th>
            </tr>
            <tr>
              <td style="padding: 12px; border: 1px solid #dee2e6;">Investment</td>
              <td style="padding: 12px; text-align: right; border: 1px solid #dee2e6; font-weight: bold;">${formatCurrency(parseFloat(data.investment) || 0)}</td>
            </tr>
            <tr style="background: #f8f9fa;">
              <td style="padding: 12px; border: 1px solid #dee2e6;">Revenue</td>
              <td style="padding: 12px; text-align: right; border: 1px solid #dee2e6; font-weight: bold;">${formatCurrency(parseFloat(data.revenue) || 0)}</td>
            </tr>
            <tr>
              <td style="padding: 12px; border: 1px solid #dee2e6;">Expenses</td>
              <td style="padding: 12px; text-align: right; border: 1px solid #dee2e6; font-weight: bold;">${formatCurrency(parseFloat(data.expenses) || 0)}</td>
            </tr>
            <tr style="background: #e9ecef; font-weight: bold;">
              <td style="padding: 12px; border: 1px solid #dee2e6;">Net Profit</td>
              <td style="padding: 12px; text-align: right; border: 1px solid #dee2e6; color: ${results.profit >= 0 ? '#28a745' : '#dc3545'};">${formatCurrency(results.profit)}</td>
            </tr>
          </table>
        </div>
        
        <div style="margin-bottom: 30px;">
          <h2 style="color: #333; font-size: 20px; margin-bottom: 15px; border-bottom: 2px solid #667eea; padding-bottom: 5px;">Performance Analysis</h2>
          <div style="background: #f8f9fa; padding: 20px; border-radius: 8px;">
            <p style="margin: 0 0 15px 0; line-height: 1.6; color: #495057;">
              <strong>Investment Analysis:</strong> ${results.roi >= 0 ? 'Positive' : 'Negative'} return on investment indicates ${results.roi >= 0 ? 'profitable' : 'loss-making'} performance.
            </p>
            <p style="margin: 0 0 15px 0; line-height: 1.6; color: #495057;">
              <strong>Profitability:</strong> ${results.profitMargin >= 20 ? 'Excellent' : results.profitMargin >= 10 ? 'Good' : results.profitMargin >= 5 ? 'Moderate' : 'Needs Improvement'} profit margin of ${formatPercentage(results.profitMargin)}.
            </p>
            <p style="margin: 0; line-height: 1.6; color: #495057;">
              <strong>Recommendation:</strong> ${results.roi >= 15 && results.profitMargin >= 10 ? 'Continue with current strategy - showing strong performance.' : results.roi >= 0 ? 'Monitor performance and consider optimization opportunities.' : 'Review strategy and implement corrective measures.'}
            </p>
          </div>
        </div>
        
        <div style="text-align: center; margin-top: 40px; padding-top: 20px; border-top: 1px solid #dee2e6;">
          <p style="margin: 0; color: #6c757d; font-size: 12px;">© 2024 ROI Calculator Pro | Professional Financial Analysis Tool</p>
          <p style="margin: 5px 0 0 0; color: #6c757d; font-size: 10px;">This report was generated automatically using advanced financial calculations.</p>
        </div>
      `;
      
      reportContainer.innerHTML = reportHTML;
      document.body.appendChild(reportContainer);
      
      try {
        const canvas = await html2canvas(reportContainer, {
          scale: 2,
          backgroundColor: '#ffffff',
          useCORS: true,
          allowTaint: true
        });
        
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'a4');
        const imgWidth = 210;
        const pageHeight = 297;
        const imgHeight = (canvas.height * imgWidth) / canvas.width;
        
        let heightLeft = imgHeight;
        let position = 0;
        
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
        
        while (heightLeft >= 0) {
          position = heightLeft - imgHeight;
          pdf.addPage();
          pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
          heightLeft -= pageHeight;
        }
        
        pdf.save(`ROI-Analysis-Report-${new Date().toISOString().split('T')[0]}.pdf`);
      } catch (error) {
        console.error('Error generating PDF:', error);
        alert('Error generating PDF. Please try again.');
      } finally {
        document.body.removeChild(reportContainer);
      }
    }
  };

  const shareResults = async () => {
    const shareText = `Check out my ROI results:\nProfit: ${formatCurrency(results.profit)}\nROI: ${formatPercentage(results.roi)}\nProfit Margin: ${formatPercentage(results.profitMargin)}`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'ROI Calculator Results',
          text: shareText,
          url: window.location.href
        });
      } catch (err) {
        console.log('Error sharing:', err);
      }
    } else {
      // Fallback: copy to clipboard
      navigator.clipboard.writeText(`${shareText}\n${window.location.href}`);
      alert('Results copied to clipboard!');
    }
  };

  const chartData = [
    {
      name: 'Investment',
      value: parseFloat(data.investment) || 0,
      fill: '#8b5cf6'
    },
    {
      name: 'Revenue',
      value: parseFloat(data.revenue) || 0,
      fill: '#10b981'
    },
    {
      name: 'Expenses',
      value: parseFloat(data.expenses) || 0,
      fill: '#ef4444'
    },
    {
      name: 'Profit',
      value: results.profit,
      fill: '#3b82f6'
    }
  ];

  const pieChartData = [
    {
      name: 'Revenue',
      value: parseFloat(data.revenue) || 0,
      fill: '#10b981'
    },
    {
      name: 'Expenses',
      value: parseFloat(data.expenses) || 0,
      fill: '#ef4444'
    },
    {
      name: 'Profit',
      value: results.profit,
      fill: '#3b82f6'
    }
  ];

  const COLORS = ['#10b981', '#ef4444', '#3b82f6'];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="max-w-4xl mx-auto p-6"
    >
      {/* Header with Dark Mode Toggle */}
      <div className="flex justify-between items-center mb-8">
        <div className="text-center flex-1">
          <motion.h1 
            initial={{ scale: 0.9 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-4xl font-bold text-gray-800 dark:text-white mb-2"
          >
            Profit & ROI Calculator
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="text-gray-600 dark:text-gray-300"
          >
            Quickly estimate your business returns
          </motion.p>
        </div>
        
        {/* Dark Mode Toggle */}
        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          onClick={() => setIsDarkMode(!isDarkMode)}
          className="p-3 rounded-lg bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 transition-all duration-200"
        >
          {isDarkMode ? '🌞' : '🌙'}
        </motion.button>
      </div>

      {/* View Mode Tabs */}
      <div className="flex justify-center mb-6">
        <div className="bg-gray-100 dark:bg-gray-800 rounded-lg p-1 inline-flex">
          <button
            onClick={() => setViewMode('single')}
            className={`px-6 py-2 rounded-md font-medium transition-all duration-200 ${
              viewMode === 'single'
                ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            Single Project
          </button>
          <button
            onClick={() => setViewMode('compare')}
            className={`px-6 py-2 rounded-md font-medium transition-all duration-200 ${
              viewMode === 'compare'
                ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            Compare Projects
          </button>
        </div>
      </div>

      {/* Hero Section */}
      <div className="text-center mb-6">
        <motion.p 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="text-lg font-medium text-indigo-600 dark:text-indigo-400 mb-4"
        >
          Calculate your business ROI in seconds — no signup needed.
        </motion.p>
        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.5 }}
          onClick={() => document.getElementById('investment-input')?.focus()}
          className="bg-indigo-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-indigo-700 transform hover:scale-105 transition-all duration-200 shadow-lg"
        >
          Try Now
        </motion.button>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="flex justify-center mb-6">
          <ShimmerLoader />
        </div>
      )}

      {/* Conditional Rendering Based on View Mode */}
      {viewMode === 'single' ? (
        // Single Project View (existing code with dark mode updates)
        <div>
          <div className="grid md:grid-cols-2 gap-6">
            <motion.div 
              initial={{ x: -50, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-md rounded-2xl shadow-xl p-6 border border-gray-200/50 dark:border-gray-700/50 hover:shadow-2xl transition-shadow duration-300"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-semibold text-gray-800 dark:text-white">Input Details</h2>
                <div className="flex items-center space-x-2">
                  <select
                    value={selectedCurrency}
                    onChange={(e) => setSelectedCurrency(e.target.value as Currency)}
                    className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent bg-white dark:bg-gray-700 text-sm font-medium text-gray-900 dark:text-white"
                  >
                    <option value="₹">₹ INR</option>
                    <option value="$">$ USD</option>
                    <option value="€">€ EUR</option>
                    <option value="£">£ GBP</option>
                  </select>
                  <button
                    onClick={handleReset}
                    className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transform hover:scale-105 transition-all duration-200 text-sm font-medium shadow-md"
                  >
                    🔄 Reset
                  </button>
                </div>
              </div>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Investment Amount ({selectedCurrency})
                  </label>
                  <input
                    id="investment-input"
                    type="text"
                    value={data.investment}
                    onChange={handleInputChange('investment')}
                    placeholder="Enter investment amount"
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200 bg-white/50 dark:bg-gray-700/50 hover:bg-white dark:hover:bg-gray-700 focus:bg-white dark:focus:bg-gray-700 text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Revenue ({selectedCurrency})
                  </label>
                  <input
                    type="text"
                    value={data.revenue}
                    onChange={handleInputChange('revenue')}
                    placeholder="Enter total revenue"
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200 bg-white/50 dark:bg-gray-700/50 hover:bg-white dark:hover:bg-gray-700 focus:bg-white dark:focus:bg-gray-700 text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Expenses ({selectedCurrency})
                  </label>
                  <input
                    type="text"
                    value={data.expenses}
                    onChange={handleInputChange('expenses')}
                    placeholder="Enter total expenses"
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200 bg-white/50 dark:bg-gray-700/50 hover:bg-white dark:hover:bg-gray-700 focus:bg-white dark:focus:bg-gray-700 text-gray-900 dark:text-white"
                  />
                </div>
              </div>
            </motion.div>

        <motion.div 
          ref={resultsRef}
          initial={{ x: 50, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.5 }}
          className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-2xl shadow-xl p-6 border border-indigo-200/50 hover:shadow-2xl transition-shadow duration-300"
        >
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-semibold text-gray-800">Results</h2>
            <div className="flex space-x-2">
              <button
                onClick={downloadPDF}
                className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transform hover:scale-105 transition-all duration-200 text-sm font-medium shadow-md"
              >
                📄 Download PDF
              </button>
              <button
                onClick={shareResults}
                className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transform hover:scale-105 transition-all duration-200 text-sm font-medium shadow-md"
              >
                📤 Share Results
              </button>
            </div>
          </div>
          
          <div className="space-y-4">
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: 0.6 }}
              className="bg-white/70 rounded-lg p-4 hover:bg-white/80 transition-colors duration-200"
            >
              <p className="text-sm text-gray-600 mb-1">Profit</p>
              <motion.p 
                key={`profit-${animatedResults.profit}`}
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                className={`text-2xl font-bold ${animatedResults.profit >= 0 ? 'text-green-600' : 'text-red-600'}`}
              >
                {formatCurrency(animatedResults.profit)}
              </motion.p>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: 0.7 }}
              className="bg-white/70 rounded-lg p-4 hover:bg-white/80 transition-colors duration-200"
            >
              <p className="text-sm text-gray-600 mb-1">ROI (Return on Investment)</p>
              <motion.p 
                key={`roi-${animatedResults.roi}`}
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                className={`text-2xl font-bold ${animatedResults.roi >= 0 ? 'text-green-600' : 'text-red-600'}`}
              >
                {formatPercentage(animatedResults.roi)}
              </motion.p>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: 0.8 }}
              className="bg-white/70 rounded-lg p-4 hover:bg-white/80 transition-colors duration-200"
            >
              <p className="text-sm text-gray-600 mb-1">Profit Margin</p>
              <motion.p 
                key={`margin-${animatedResults.profitMargin}`}
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                className={`text-2xl font-bold ${animatedResults.profitMargin >= 0 ? 'text-green-600' : 'text-red-600'}`}
              >
                {formatPercentage(animatedResults.profitMargin)}
              </motion.p>
            </motion.div>
          </div>
        </motion.div>
      </div>

      <motion.div 
        initial={{ y: 50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.6 }}
        className="mt-8 bg-white/80 backdrop-blur-md rounded-2xl shadow-xl p-6 border border-gray-200/50 hover:shadow-2xl transition-shadow duration-300"
      >
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold text-gray-800">Visual Comparison</h2>
          <div className="flex space-x-2">
            <button
              onClick={() => setChartView('bar')}
              className={`px-4 py-2 rounded-lg font-medium transition-all duration-200 ${
                chartView === 'bar' 
                  ? 'bg-indigo-600 text-white' 
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              📊 Bar Chart
            </button>
            <button
              onClick={() => setChartView('pie')}
              className={`px-4 py-2 rounded-lg font-medium transition-all duration-200 ${
                chartView === 'pie' 
                  ? 'bg-indigo-600 text-white' 
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              🥧 Pie Chart
            </button>
          </div>
        </div>
        
        <div className="relative">
          {chartView === 'bar' ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="name" stroke="#6b7280" />
                <YAxis stroke="#6b7280" />
                <Tooltip 
                  formatter={(value: number) => formatCurrency(value)}
                  contentStyle={{ 
                    backgroundColor: 'rgba(255, 255, 255, 0.9)', 
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px'
                  }}
                />
                <Legend />
                <Bar dataKey="value" name={`Amount (${selectedCurrency})`} radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={pieChartData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={(entry: any) => `${entry.name}: ${formatCurrency(entry.value)}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {pieChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  formatter={(value: number) => formatCurrency(value)}
                  contentStyle={{ 
                    backgroundColor: 'rgba(255, 255, 255, 0.9)', 
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px'
                  }}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
          
          {/* Brand Watermark */}
          <div className="absolute top-2 right-2 text-xs text-gray-400 dark:text-gray-500 font-medium opacity-70">
            ROI Calculator Pro
          </div>
        </div>
      </motion.div>
        </div>
      ) : (
        // Compare Projects View
        <div className="grid md:grid-cols-2 gap-6">
          {/* Project 1 */}
          <motion.div 
            initial={{ x: -50, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-md rounded-2xl shadow-xl p-6 border border-gray-200/50 dark:border-gray-700/50 hover:shadow-2xl transition-shadow duration-300"
          >
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-4">Project A</h3>
            <div className="space-y-3">
              <input
                type="text"
                value={project1.data.investment}
                onChange={(e) => updateProjectData(1, 'investment', e.target.value)}
                placeholder="Investment"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white/50 dark:bg-gray-700/50 text-sm text-gray-900 dark:text-white"
              />
              <input
                type="text"
                value={project1.data.revenue}
                onChange={(e) => updateProjectData(1, 'revenue', e.target.value)}
                placeholder="Revenue"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white/50 dark:bg-gray-700/50 text-sm text-gray-900 dark:text-white"
              />
              <input
                type="text"
                value={project1.data.expenses}
                onChange={(e) => updateProjectData(1, 'expenses', e.target.value)}
                placeholder="Expenses"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white/50 dark:bg-gray-700/50 text-sm text-gray-900 dark:text-white"
              />
              <div className="pt-2 border-t border-gray-200 dark:border-gray-600">
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300">ROI: <span className={project1.results.roi >= 0 ? 'text-green-600' : 'text-red-600'}>{formatPercentage(project1.results.roi)}</span></p>
              </div>
            </div>
          </motion.div>

          {/* Project 2 */}
          <motion.div 
            initial={{ x: 50, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.5 }}
            className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-md rounded-2xl shadow-xl p-6 border border-gray-200/50 dark:border-gray-700/50 hover:shadow-2xl transition-shadow duration-300"
          >
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-4">Project B</h3>
            <div className="space-y-3">
              <input
                type="text"
                value={project2.data.investment}
                onChange={(e) => updateProjectData(2, 'investment', e.target.value)}
                placeholder="Investment"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white/50 dark:bg-gray-700/50 text-sm text-gray-900 dark:text-white"
              />
              <input
                type="text"
                value={project2.data.revenue}
                onChange={(e) => updateProjectData(2, 'revenue', e.target.value)}
                placeholder="Revenue"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white/50 dark:bg-gray-700/50 text-sm text-gray-900 dark:text-white"
              />
              <input
                type="text"
                value={project2.data.expenses}
                onChange={(e) => updateProjectData(2, 'expenses', e.target.value)}
                placeholder="Expenses"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white/50 dark:bg-gray-700/50 text-sm text-gray-900 dark:text-white"
              />
              <div className="pt-2 border-t border-gray-200 dark:border-gray-600">
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300">ROI: <span className={project2.results.roi >= 0 ? 'text-green-600' : 'text-red-600'}>{formatPercentage(project2.results.roi)}</span></p>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
};

export default ProfitROICalculator;
