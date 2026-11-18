import React from "react";
import { useNavigate } from "react-router-dom";
import PatientCard from "../components/PatientCard";
import "./dashboard.css";

const PLACEHOLDER_PATIENTS = [
  { id: 1, name: "John Smith", lastSessionDate: "November 3, 2026" },
  { id: 2, name: "Joe Shmoe", lastSessionDate: "October 29, 2026" },
  { id: 3, name: "Jane Doe", lastSessionDate: "October 24, 2026" },
  { id: 4, name: "Jack Miller", lastSessionDate: "No sessions completed" },
];

export function Dashboard() {
  const navigate = useNavigate();

  const handleSelectPatient = (patient) => {
    // Navigates to the patient profile page when a card is clicked
    navigate("/patient");
  };

  return (
    <div className="dashboard-page">
      <div className="dashboard-container">
        {/* Top Header */}
        <div className="dashboard-header">
          <div>
            <h1 className="dashboard-title">Patients</h1>
            <p className="dashboard-subtitle">
              Select a patient to view their profile and therapy sessions
            </p>
          </div>
          <button
            type="button"
            className="primary-btn"
            onClick={() => console.log("Create patient clicked")}
          >
            + Create Patient
          </button>
        </div>

        {/* Main Card Container*/}
        <div className="dashboard-section-card">
          <div className="patient-card-list">
            {PLACEHOLDER_PATIENTS.map((patient) => (
              <PatientCard
                key={patient.id}
                name={patient.name}
                lastSessionDate={patient.lastSessionDate}
                onCardClick={() => handleSelectPatient(patient)}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}