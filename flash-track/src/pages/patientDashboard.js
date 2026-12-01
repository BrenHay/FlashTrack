import { useEffect, useState } from "react";
import { supabase } from "../utils/supabase";
import { ProgressChart } from "../components/ProgressChart";
import "./profile.css";
import "./patient.css";
import "./patientDashboard.css";

export function PatientDashboard() {
    const [loading, setLoading] = useState(true);
    const [error, setError]= useState("");
    const [patient, setPatient] = useState(null);

    useEffect(()=>{
        async function load() {
            const { data: auth, error: authError }=
                await supabase.auth.getUser();
            
            if (authError || !auth.user){
                setError("Please sign in again.");
                setLoading(false);
                return;
            }

            const {data:mapping, error:mappingError}=
                await supabase
                    .from("patient_login")
                    .select("patient_id")
                    .eq("user_id", auth.user.id)
                    .maybeSingle();
            
            if (mappingError || !mapping){
                setError(mappingError?.message || "Patient account not linked.");
                setLoading(false);
                return;
            }

            console.log("mapping:", mapping, "error:", mappingError);
            const { data, error: patientError }=
                await supabase  
                    .from("patient_profile")
                    .select('patient_id, profile_name, session(session_id,date, therapy_metric_measurement, therapy(therapy_name, therapy_metric_name))')
                    .eq("patient_id", mapping.patient_id)
                    .maybeSingle();
            
            //console logs for testing data retrieval
            console.log("PATIENT PROFILE:", data);
            console.log("SESSIONS:", data?.session);
            console.log("profile:", data, "Error:", patientError);

            if (patientError || !data){
                setError(patientError?.message || "Patient profile not found.");
                setLoading(false);
                return;
            }

            setPatient(data);
            setLoading(false);
        }
        load();

    }, []);

    if (loading) return <p>Loading your progress...</p>;
    if (error) return <p role="alert">{error}</p>;

    const sessions = [...(patient.session || [])].sort((a, b) =>
  (b.date || "").localeCompare(a.date || "")
);
    

return (
  <main className="profile patient-dashboard">
    <header className="patient-top">
        <h1>{patient.profile_name || "Your progress"}</h1>
        <p>{sessions.length === 1 ? "1 session" : `${sessions.length} sessions`}</p>
    </header>

    {sessions.length > 0 && (
    <section className="profile-card">
      <h2>Progress</h2>
      <ProgressChart sessions={sessions} />
    </section>
  )}

    {sessions.length === 0 ? (
      <p className="profile-card patient-dashboard-empty">No sessions yet.</p>
    ) : (
      <ul className="patient-dashboard-sessions">
        {sessions.map((session) => (
            <li className="patient-dashboard-session"
             key={session.session_id}>
                <article>
                    <h2>{session.therapy?.therapy_name || "Therapy session"}</h2>
                    <p>{session.date}</p>
                    <p>
                    {session.therapy?.therapy_metric_name || "Measurement"}:
                    {" "}
                    {session.therapy_metric_measurement ?? "No result"}
                    </p>
                </article>
            </li>
            ))}     
      </ul>
    )}
  </main>
);

}

