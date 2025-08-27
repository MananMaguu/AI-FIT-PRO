import React, { useEffect, useState, Suspense } from 'react';
import { useParams } from 'react-router-dom';
import '../styles/Dashboard.css';

const Dashboard = () => {
  const [dashboardData, setDashboardData] = useState('Welcome!');
  const [exerciseCount, setExerciseCount] = useState(0);
  const { exerciseSlug } = useParams();
  const [ActivityComponent, setActivityComponent] = useState(null);

  useEffect(() => {
    loadActivityComponent();
  }, [exerciseSlug]);

  const loadActivityComponent = async () => {
    if (!exerciseSlug) return;
    
    try {
      const exerciseName = exerciseSlug
        .split('-')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join('');
      
      const module = await import(`./activities/${exerciseName}.jsx`);
      setActivityComponent(() => module.default);
    } catch (error) {
      console.error('Error loading activity:', error);
      setDashboardData(`Could not load ${exerciseSlug} activity`);
    }
  };

  // Function to handle count changes from activity components
  const handleCountChange = (count) => {
    setExerciseCount(count);
    console.log('Exercise count updated:', count); // For debugging
  };

  return (
    <div className="dashboard">
      <div className="dashboard-container">
        {/* Header Section */}
        <div className="header-section">
          <h2 className="header-title">
            Exercise Dashboard
          </h2>
          <p className="header-description">
            {dashboardData}
          </p>
        </div>

        {/* Stats Banner - Moved to top for better visibility */}
        {exerciseSlug && (
          <div className="stats-banner">
            <div className="stats-banner-content">
              <div className="banner-item exercise-info">
                <span className="banner-label">Current Exercise</span>
                <span className="banner-value">{exerciseSlug.split('-').join(' ')}</span>
              </div>
              <div className="banner-item count-info">
                <span className="banner-label">Total Count</span>
                <span className="banner-value" id="exercise-count">{exerciseCount}</span>
              </div>
            </div>
          </div>
        )}

        {/* Quick Tips Banner */}
        <div className="tips-banner">
          <div className="tips-banner-header">
            <span className="tips-icon">💡</span>
            <h3 className="tips-banner-title">Quick Tips</h3>
          </div>
          <div className="tips-banner-content">
            <div className="tip-banner-item">
              <span className="tip-bullet">•</span>
              Maintain proper form throughout the exercise
            </div>
            <div className="tip-banner-item">
              <span className="tip-bullet">•</span>
              Stay hydrated during your workout
            </div>
            <div className="tip-banner-item">
              <span className="tip-bullet">•</span>
              Take breaks when needed
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="main-content">
          {/* Activity Section */}
          <div className="activity-section">
            <h3 className="activity-title">
              Activity Tracker
            </h3>
            <Suspense 
              fallback={
                <div className="loading-container">
                  <div className="loading-content">
                    <div className="loading-spinner"></div>
                    <p className="loading-text">Loading exercise...</p>
                  </div>
                </div>
              }
            >
              {ActivityComponent && (
                <ActivityComponent 
                  onCountChange={handleCountChange}
                  onBicepCurlCountChange={handleCountChange}
                  onPushUpCountChange={handleCountChange}
                  onSquatCountChange={handleCountChange}
                  onArnoldPressCountChange={handleCountChange}
                />
              )}
            </Suspense>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;