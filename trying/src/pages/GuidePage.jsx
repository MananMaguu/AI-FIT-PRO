import React, { useState } from "react";
import { useUser, SignInButton, SignUpButton, UserButton } from "@clerk/clerk-react";
import { Navigate } from "react-router-dom";
import SignInPage from "../components/SignInPage";
import Card from "../components/Card";
import TodoList from "../components/TodoList";
import "../styles/GuidePage.css";

export default function GuidePage() {
  const [searchValue, setSearchValue] = useState("");
  const { isSignedIn, user } = useUser();

  if (!isSignedIn) {
    return <SignInPage />;
  }

  function search(event) {
    const value = event.target.value;
    setSearchValue(value);
  }

  return (
    <section className="guide-section">
      <div className="guide-container">
        {/* Header Section */}
        <div className="header-section">
          <div className="header-content">
            <h2 className="site-title">
              AI-FIT-PRO
            </h2>
            <div className="user-section">
              {!isSignedIn ? (
                <>
                  <SignInButton mode="modal">
                    <button className="sign-in-button">
                      Sign In
                    </button>
                  </SignInButton>
                  <SignUpButton mode="modal">
                    <button className="sign-up-button">
                      Sign Up
                    </button>
                  </SignUpButton>
                </>
              ) : (
                <div className="user-welcome">
                  <span className="welcome-text">Welcome, {user.firstName || 'User'}!</span>
                  <UserButton afterSignOutUrl="/" />
                </div>
              )}
            </div>
          </div>
          <p className="description">
            AI-FIT-PRO is an enthusiastic community comprised of individuals who
            have a profound love for physical fitness. We are a collective of
            passionate individuals driven by a desire to share our extensive
            knowledge and expertise with others, fostering a community focused on
            promoting wellness and vitality.
          </p>

          {/* Todo List */}
          <TodoList />
          
          {/* Search Bar */}
          <div className="search-container">
            <div className="search-wrapper">
              <input
                type="text"
                placeholder="Search exercises..."
                onChange={search}
                value={searchValue}
                className="search-input"
                required
              />
              <div className="search-icon">
                <svg 
                  width="20"
                  height="20"
                  fill="none" 
                  strokeLinecap="round" 
                  strokeLinejoin="round" 
                  strokeWidth="2" 
                  viewBox="0 0 24 24" 
                  stroke="currentColor"
                >
                  <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Exercise Cards Grid */}
        <div className="divider">
          <div className="divider-line" aria-hidden="true"></div>
          <div className="divider-text">
            <span>Available Exercises</span>
          </div>
        </div>

        // Inside the GuidePage component, update the grid container section:
        
        {/* Grid container */}
        <div className="grid-container">
          <Card searchQuery={searchValue} />
          {/* Mobile swipe indicator */}
          <div className="swipe-indicator"></div>
        </div>
      </div>

      {/* Footer */}
      <footer className="footer">
        <div className="footer-content">
          <p className="footer-text">
            © 2024 Flex-It-Out. All rights reserved.
          </p>
        </div>
      </footer>
    </section>
  );
}