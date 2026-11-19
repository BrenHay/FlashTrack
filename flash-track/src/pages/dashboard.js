import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../utils/supabase";
import PatientCard from "../components/PatientCard";
import "./dashboard.css";

/*
const PLACEHOLDER_PATIENTS = [
  { id: 1, name: "John Smith", lastSessionDate: "November 3, 2026" },
  { id: 2, name: "Joe Shmoe", lastSessionDate: "October 29, 2026" },
  { id: 3, name: "Jane Doe", lastSessionDate: "October 24, 2026" },
  { id: 4, name: "Jack Miller", lastSessionDate: "No sessions completed" },
];
*/

const formatSupabaseDate = (dateString) => {
  if (!dateString) return '';
  
  // Append T00:00:00 so that JS knows its a local time (prevents weird timezone stuff)
  const date = new Date(`${dateString}T00:00:00`)

  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function Dashboard() {
  const navigate = useNavigate();
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboard() {
      // Get the Auth UID of the account that is currently logged in
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        setLoading(false);
        return;
      }

      // Get all of this UID's patients (if they have any / are a therapist)
      const { data: patientRows, error: patientError } = await supabase
        .from("patient_profile")
        .select("patient_id, profile_name")
        .eq("therapist_id", user.id);

      if (patientError || !patientRows) {
        console.error("Error loading patients:", patientError);
        setLoading(false);
        return;
      }

      // Get all the patients' sessions and sort them by newest first
      const patientIds = patientRows.map((p) => p.patient_id);
      const latestSessionByPatient = {};

      if (patientIds.length > 0) {
        const { data: sessionRows, error: sessionError } = await supabase
          .from("session")
          .select("patient_id, date")
          .in("patient_id", patientIds)
          .order("date", { ascending: false });

        if (!sessionError && sessionRows) {
          for (const row of sessionRows) {
            // Rows are sorted by newest first, so the first match is the most recent session date
            if (!latestSessionByPatient[row.patient_id]) {
              latestSessionByPatient[row.patient_id] = row.date;
            }
          }
        }
      }

      // Combine patient info with their most recent session date
      const combined = patientRows.map((p) => ({
        id: p.patient_id,
        name: p.profile_name,
        lastSessionDate:
          formatSupabaseDate(latestSessionByPatient[p.patient_id]) || "No sessions completed",
      }));

      setPatients(combined);
      setLoading(false);
    }

    loadDashboard();
  }, []);

  // Opens this patient's card on the Patients page (it reads ?open= from the URL)
  const handleSelectPatient = (patient) => {
    navigate(`/patient?open=${patient.id}`);
  };

  // Same, but also brings up the "Delete patient?" box so they can confirm
  const handleRemovePatient = (patient) => {
    navigate(`/patient?open=${patient.id}&remove=1`);
  };

  return (
    <div className="dashboard-page">
      <div className="dashboard-container">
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
            onClick={() => navigate("/patient?add=1")}
          >
            + Create Patient
          </button>
        </div>

        <div className="dashboard-section-card">
          {loading ? (
            <p>Loading patients...</p>
          ) : patients.length === 0 ? (
            <p>No patients found.</p>
          ) : (
            <div className="patient-card-list">
              {patients.map((patient) => (
                <PatientCard
                  key={patient.id}
                  name={patient.name}
                  lastSessionDate={patient.lastSessionDate}
                  onCardClick={() => handleSelectPatient(patient)}
                  onEdit={() => handleSelectPatient(patient)}
                  onRemove={() => handleRemovePatient(patient)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}