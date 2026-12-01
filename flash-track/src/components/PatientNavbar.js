import { NavLink } from "react-router-dom";
import { supabase } from "../utils/supabase";
import "./patientNavbar.css";

export function PatientNavbar() {
  async function signOut() {
    await supabase.auth.signOut();
    window.location.hash = "/";
  }

  return (
    <header className="patient-navbar">
      <NavLink to="/patient-dashboard">My Dashboard</NavLink>
      <button type="button" onClick={signOut}>Sign out</button>
    </header>
  );
}