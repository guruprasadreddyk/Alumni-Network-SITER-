import React from 'react';
import { Link } from 'react-router-dom';
import { Construction } from 'lucide-react';

const Placeholder = ({ title, description, icon: Icon = Construction }) => {
  // Check if icon is a string (emoji) or a React component
  const isEmoji = typeof Icon === 'string';
  
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full text-center">
        <div className="mx-auto h-16 w-16 bg-yellow-100 rounded-full flex items-center justify-center mb-6">
          {isEmoji ? (
            <span className="text-3xl">{Icon}</span>
          ) : (
            <Icon className="h-8 w-8 text-yellow-600" />
          )}
        </div>
        
        <h1 className="text-3xl font-bold text-gray-900 mb-4">
          {title}
        </h1>
        
        <p className="text-lg text-gray-600 mb-8">
          {description}
        </p>
        
        <div className="space-y-4">
          <Link
            to="/dashboard"
            className="btn-primary w-full"
          >
            Back to Dashboard
          </Link>
          
          <Link
            to="/timeline"
            className="btn-secondary w-full"
          >
            View Timeline
          </Link>
        </div>
        
        <div className="mt-8 p-4 bg-blue-50 rounded-lg">
          <p className="text-sm text-blue-800">
            <strong>Note:</strong> This feature is under development. 
            The core functionality (authentication, posts, timeline) is fully working.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Placeholder;
