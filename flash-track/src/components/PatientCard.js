import React, { useState } from "react";

export default function PatientCard({ name, lastSessionDate, onCardClick, onEdit, onRemove }) {
  const [menuOpen, setMenuOpen] = useState(false);

  const handleDotsClick = (e) => {
    e.stopPropagation(); // Prevents the card from being clicked
    setMenuOpen((prev) => !prev);
  };

  const handleOptionClick = (e, action) => {
    e.stopPropagation();
    setMenuOpen(false);
    action?.();
  };

  // Edit and Remove both take you to the Patients page, where renaming and deleting live
  return (
    <div className="patient-card" onClick={onCardClick}>
      <div className="patient-card-info">
        <h3 className="patient-name">{name}</h3>
        <p className="patient-date">Last session: {lastSessionDate}</p>
      </div>

      <div className="patient-card-actions">
        <button
          type="button"
          className="three-dots-btn"
          onClick={handleDotsClick}
          aria-label="Additional settings"
        >
          &#8942;
        </button>

        {menuOpen && (
          <div className="settings-dropdown">
            <button
              type="button"
              className="dropdown-item"
              onClick={(e) => handleOptionClick(e, onEdit)}
            >
              Edit Patient
            </button>
            <button
              type="button"
              className="dropdown-item danger"
              onClick={(e) => handleOptionClick(e, onRemove)}
            >
              Remove Profile
            </button>
          </div>
        )}
      </div>
    </div>
  );
}