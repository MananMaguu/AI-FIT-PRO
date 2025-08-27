import React, { useState, useEffect } from "react";
import jsonData from "../DB/exercise.json";
import { useNavigate } from 'react-router-dom';
import "../styles/Card.css";

export default function Card({ searchQuery }) {
  const navigate = useNavigate();
  
  // Current filter states (what's displayed)
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedDifficulty, setSelectedDifficulty] = useState("All");
  const [selectedMuscleGroup, setSelectedMuscleGroup] = useState("All");
  
  // Pending filter states (what user is selecting)
  const [pendingCategory, setPendingCategory] = useState("All");
  const [pendingDifficulty, setPendingDifficulty] = useState("All");
  const [pendingMuscleGroup, setPendingMuscleGroup] = useState("All");
  
  // Remove modal state and selected exercise state
  const [totalCount, setTotalCount] = useState(0);

  // Extract unique categories, difficulty levels, and muscle groups
  const categories = ["All", ...new Set(jsonData.map(ex => ex.category || "General"))];
  const difficultyLevels = ["All", ...new Set(jsonData.map(ex => ex.difficulty || "Intermediate"))];
  const muscleGroups = ["All", ...new Set(jsonData.map(ex => ex.muscleGroup || "Full Body"))];

  // Initialize pending filters with current filters
  useEffect(() => {
    setPendingCategory(selectedCategory);
    setPendingDifficulty(selectedDifficulty);
    setPendingMuscleGroup(selectedMuscleGroup);
  }, [selectedCategory, selectedDifficulty, selectedMuscleGroup]);

  // Apply all filters
  const filteredExercises = jsonData.filter((exercise) => {
    // Text search filter
    const matchesSearch = exercise.exercise.toLowerCase().includes(searchQuery.toLowerCase());
    
    // Category filter
    const matchesCategory = selectedCategory === "All" || 
      exercise.category === selectedCategory || 
      (!exercise.category && selectedCategory === "General");
    
    // Difficulty filter
    const matchesDifficulty = selectedDifficulty === "All" || 
      exercise.difficulty === selectedDifficulty || 
      (!exercise.difficulty && selectedDifficulty === "Intermediate");
    
    // Muscle group filter
    const matchesMuscleGroup = selectedMuscleGroup === "All" || 
      exercise.muscleGroup === selectedMuscleGroup || 
      (!exercise.muscleGroup && selectedMuscleGroup === "Full Body");
    
    return matchesSearch && matchesCategory && matchesDifficulty && matchesMuscleGroup;
  });

  // Sort exercises alphabetically
  const sortedExercises = filteredExercises.sort((a, b) =>
    a.exercise.localeCompare(b.exercise)
  );

  // Update total count when filtered exercises change
  useEffect(() => {
    setTotalCount(sortedExercises.length);
  }, [sortedExercises]);

  // Handle Apply Filters button click
  const applyFilters = () => {
    setSelectedCategory(pendingCategory);
    setSelectedDifficulty(pendingDifficulty);
    setSelectedMuscleGroup(pendingMuscleGroup);
  };

  // Handle Reset Filters button click
  const resetFilters = () => {
    // Reset both current and pending filters
    setSelectedCategory("All");
    setSelectedDifficulty("All");
    setSelectedMuscleGroup("All");
    setPendingCategory("All");
    setPendingDifficulty("All");
    setPendingMuscleGroup("All");
  };

  // Handle Try It Here button click
  const handleTryItClick = (exerciseName) => {
    const exerciseSlug = exerciseName.toLowerCase().replace(/\s+/g, '-');
    navigate(`/dashboard/${exerciseSlug}`);
  };

  if (sortedExercises.length === 0) {
    return (
      <div className="no-results">
        <p>No exercises found for the current filters. Try adjusting your search criteria!</p>
        <button 
          className="reset-filters-button"
          onClick={resetFilters}
        >
          Reset All Filters
        </button>
      </div>
    );
  }

  // Check if any filters have been changed but not applied
  const hasUnappliedChanges = 
    pendingCategory !== selectedCategory || 
    pendingDifficulty !== selectedDifficulty || 
    pendingMuscleGroup !== selectedMuscleGroup;

  return (
    <>
      {/* Filter Controls */}
      <div className="filter-container">
        <div className="filter-stats">
          <div className="total-count">
            <span className="count-label">Total Exercises:</span>
            <span className="count-value">{totalCount}</span>
          </div>
        </div>
        
        <div className="filter-controls">
          <div className="filter-group">
            <label htmlFor="category-filter">Category:</label>
            <select 
              id="category-filter" 
              value={pendingCategory}
              onChange={(e) => setPendingCategory(e.target.value)}
              className="filter-select"
            >
              {categories.map(category => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>
          
          <div className="filter-group">
            <label htmlFor="difficulty-filter">Difficulty:</label>
            <select 
              id="difficulty-filter" 
              value={pendingDifficulty}
              onChange={(e) => setPendingDifficulty(e.target.value)}
              className="filter-select"
            >
              {difficultyLevels.map(level => (
                <option key={level} value={level}>{level}</option>
              ))}
            </select>
          </div>
          
          <div className="filter-group">
            <label htmlFor="muscle-filter">Muscle Group:</label>
            <select 
              id="muscle-filter" 
              value={pendingMuscleGroup}
              onChange={(e) => setPendingMuscleGroup(e.target.value)}
              className="filter-select"
            >
              {muscleGroups.map(group => (
                <option key={group} value={group}>{group}</option>
              ))}
            </select>
          </div>
          
          <div className="filter-actions">
            <button 
              className="apply-filters-button"
              onClick={applyFilters}
              disabled={!hasUnappliedChanges}
            >
              Apply Filters
            </button>
            
            <button 
              className="reset-filters-button"
              onClick={resetFilters}
            >
              Reset Filters
            </button>
          </div>
        </div>
        
        {hasUnappliedChanges && (
          <div className="filter-notification">
            <p>You have unapplied filter changes. Click "Apply Filters" to see results.</p>
          </div>
        )}
      </div>

      {/* Exercise Cards Grid */}
      <div className="card-container">
        {sortedExercises.map((exercise, index) => (
          <div key={index} className="card">
            <div className="card-image-container">
              <img 
                className="card-image" 
                loading="lazy" 
                src={exercise.image} 
                alt={exercise.exercise} 
              />
              {/* Removed card-image-overlay and preview button */}
            </div>
            
            <div className="card-title">{exercise.exercise}</div>

            <div className="card-meta">
              <span><b>Category:</b> {exercise.category || "General"}</span> <br />
              <span><b>Muscle Group:</b> {exercise.muscleGroup || "Full Body"}</span> <br />
              <span><b>Difficulty:</b> {exercise.difficulty || "Intermediate"}</span> <br />
              <span><b>Equipment:</b> {exercise.equipment || "None"}</span> <br />
              <span><b>Duration:</b> {exercise.duration || "Varies"}</span>
            </div>

            <div className="card-instructions">
              <ul className="instructions-list">
                {exercise.instructions.map((instruction, i) => (
                  <li key={i}>{instruction}</li>
                ))}
              </ul>
            </div>

            <div className="card-links">
              <a
                href={exercise.videoLink}
                target="_blank"
                rel="noreferrer"
                className="video-link"
              >
                Watch Video
              </a>
              <button
                className="try-button"
                onClick={() => handleTryItClick(exercise.exercise)}
              >
                Try It Here
              </button>
            </div>
          </div>
        ))}
      </div>
      {/* Removed Exercise Preview Modal */}
    </>
  );
}