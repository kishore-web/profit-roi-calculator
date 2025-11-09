import React, { useState } from 'react';
import { motion } from 'framer-motion';

const Footer: React.FC = () => {
  const [showChangelog, setShowChangelog] = useState(false);
  
  return (
    <motion.footer 
      initial={{ y: 50, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, delay: 0.3 }}
      className="bg-white/60 dark:bg-gray-900/60 backdrop-blur-sm border-t border-gray-200/50 dark:border-gray-700/50 mt-auto"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="text-center">
          <div className="flex items-center justify-center space-x-4 mb-2">
            <p className="text-gray-600 dark:text-gray-400 text-sm">
              Made with <span className="text-red-500">❤️</span> using React & Tailwind
            </p>
            <span className="text-xs bg-indigo-100 dark:bg-indigo-900 text-indigo-800 dark:text-indigo-200 px-2 py-1 rounded-full font-medium">
              v2.0.0
            </span>
          </div>
          
          <div className="flex items-center justify-center space-x-4">
            <p className="text-gray-500 dark:text-gray-500 text-xs">
              © 2024 ROI Calculator Pro. All rights reserved.
            </p>
            <button
              onClick={() => setShowChangelog(!showChangelog)}
              className="text-xs text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 transition-colors duration-200"
            >
              {showChangelog ? 'Hide' : 'Show'} Changelog
            </button>
          </div>
          
          {showChangelog && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-4 text-left bg-gray-50 dark:bg-gray-800 rounded-lg p-4 max-w-2xl mx-auto"
            >
              <h3 className="font-semibold text-gray-800 dark:text-white mb-2">Changelog</h3>
              <div className="space-y-2 text-xs text-gray-600 dark:text-gray-400">
                <div>
                  <span className="font-medium text-indigo-600 dark:text-indigo-400">v2.0.0</span> - Latest Release
                  <ul className="ml-4 mt-1 space-y-1">
                    <li>• Added light/dark mode toggle</li>
                    <li>• Enhanced currency formatting with decimals</li>
                    <li>• Added Compare Projects feature</li>
                    <li>• Added loading shimmer animations</li>
                    <li>• Added PDF export and social sharing</li>
                    <li>• Added pie chart view option</li>
                  </ul>
                </div>
                <div>
                  <span className="font-medium text-gray-600 dark:text-gray-500">v1.0.0</span> - Initial Release
                  <ul className="ml-4 mt-1 space-y-1">
                    <li>• Basic ROI calculation functionality</li>
                    <li>• Bar chart visualization</li>
                    <li>• Responsive design</li>
                  </ul>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </motion.footer>
  );
};

export default Footer;
