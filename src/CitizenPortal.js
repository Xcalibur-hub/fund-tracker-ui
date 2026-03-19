// src/CitizenPortal.js
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatUnits } from 'ethers';
// We don't need to import App.css, App.js does it globally.

function CitizenPortal({ projects }) {
  const [searchTerm, setSearchTerm] = useState("");

  // --- THIS IS THE CORRECTED BLOCK ---
  const filteredProjects = projects.filter(project => {
    // Add default empty strings to prevent 'undefined' error
    const name = project.name || ""; 
    const id = project.id || "";
    
    return name.toLowerCase().includes(searchTerm.toLowerCase()) ||
           id.toLowerCase().includes(searchTerm.toLowerCase());
  });
  // --- END OF FIX ---

  return (
    <div className="CitizenPortal">
      <h2>Transparency in Action.</h2>
      <p>Track every dollar of public spending in real-time.</p>

      <input
        type="text"
        placeholder="Search by project name or ID..."
        className="SearchBar"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
      />

      <div className="ProjectGrid">
        
        {projects.length === 0 ? (
          <p>Loading projects or none found...</p>
        ) : filteredProjects.length === 0 ? (
          <p>No projects match your search.</p>
        ) : (
          filteredProjects.map((project) => {
            
            let percentage = 0;
            const total = Number(project.totalBudget);
            const spent = Number(project.budgetSpent);
            if (total > 0) percentage = (spent / total) * 100;
            
            const totalFormatted = formatUnits(project.totalBudget, 6);
            const spentFormatted = formatUnits(project.budgetSpent, 6);
            const statusClass = `status-${project.status.replace(/\s+/g, '')}`;

            return (
              <Link to={`/project/${project.id}`} key={project.id} className="ProjectCardLink">
                <div className="ProjectCard">
                  
                  <span className={`StatusBadge ${statusClass}`}>
                    {project.status || "Unknown"} {/* Add fallback for status */}
                  </span>

                  <h3>{project.name}</h3>
                  
                  <p style={{ fontSize: '14px', color: '#aaa' }}>ID: {project.id}</p>
                  
                  {total > 0 ? (
                    <div className="ProgressInfo">
                      <div className="ProgressText">
                        <span>${spentFormatted}</span>
                        <span>${totalFormatted}</span>
                      </div>
                      <div className="ProgressBar">
                        <div 
                          className="ProgressBarFill" 
                          style={{ width: `${percentage}%` }}
                        ></div>
                      </div>
                    </div>
                  ) : (
                    <div className="ProgressInfo">
                      <p style={{ fontSize: '14px', margin: 0 }}>
                        <strong>Est. Budget:</strong> {formatUnits(project.estimatedBudget, 6)} USDC
                      </p>
                    </div>
                  )}
                </div>
              </Link>
            );
          })
        )}
      </div>
    </div>
  );
}
export default CitizenPortal;