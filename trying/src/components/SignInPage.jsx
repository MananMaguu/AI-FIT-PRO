import React from 'react';
import { SignInButton, SignUpButton } from '@clerk/clerk-react';
import '../styles/SignInPage.css';

export default function SignInPage() {
  return (
    <div className="signin-container">
      <div className="signin-content">
        <div className="signin-left">
          <div className="signin-header">
            <h2 className="signin-title">AI-Fit-Pro</h2>
            <p className="signin-subtitle">Your Personal Fitness Journey Starts Here</p>
          </div>
          <div className="signin-description">
            <p>Join our community of fitness enthusiasts and transform your workout experience with AI-powered guidance.</p>
            <ul className="feature-list">
              <li>✓ Personalized workout plans</li>
              <li>✓ Expert exercise guidance</li>
              <li>✓ Progress tracking</li>
              <li>✓ Community support</li>
            </ul>
          </div>
          <div className="auth-buttons">
            <SignInButton mode="modal">
              <button className="signin-button">Sign In</button>
            </SignInButton>
            <SignUpButton mode="modal">
              <button className="signup-button">Sign Up</button>
            </SignUpButton>
          </div>
        </div>
        <div className="signin-right">
          <div className="image-overlay"></div>
          <div className="right-content">
            <div className="stats-preview">
              <div className="stat-item">
                <span className="stat-number">1000+</span>
                <span className="stat-label">Active Users</span>
              </div>
              <div className="stat-item">
                <span className="stat-number">50+</span>
                <span className="stat-label">AI-Powered Exercises</span>
              </div>
              <div className="stat-item">
                <span className="stat-number">24/7</span>
                <span className="stat-label">Training Support</span>
              </div>
            </div>
            <div className="testimonial-carousel">
              <div className="testimonial">
                <p className="testimonial-text">"AI-Fit-Pro transformed my workout routine. The real-time feedback is incredible!"</p>
                <p className="testimonial-author">- Sarah J.</p>
              </div>
            </div>
            <div className="motivational-quote">
              <p>"The only bad workout is the one that didn't happen"</p>
              <div className="quote-decoration"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}