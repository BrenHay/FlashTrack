import { useEffect, useRef, useState } from "react";
import { supabase } from "../utils/supabase";
import { ProgressChart } from "../components/ProgressChart";
import { BsPencil } from "react-icons/bs";
import "./profile.css";
import "./patient.css";
import "./patientDashboard.css";

export function PatientDashboard() {
    const [loading, setLoading] = useState(true);
    const [error, setError]= useState("");
    const [patient, setPatient] = useState(null);
    const [userId, setUserId] = useState(null);

    // comments, same idea as Brenden's comments on the therapist patient page
    const [comments, setComments] = useState([]);
    const [comment, setComment] = useState("");
    const [sendStatus, setSendStatus] = useState("");
    const [sendStatusMessage, setSendStatusMessage] = useState("");
    const commentsEndRef = useRef(null);

    async function loadComments(patientId, myId) {
        const { data, error } = await supabase
            .from("comments")
            .select("*")
            .eq("patient_id", patientId)
            .order("created_at");

        if (error) {
            console.error("Error loading comments:", error.message);
            setComments([]);
            return;
        }
        // your own comments say "You", the rest are from your therapist
        setComments(data.map((c) => ({ user: c.user_id === myId ? "You" : "Your therapist",
             comment: c.comment, date: new Date(c.created_at).toLocaleString() })));
    }

    async function sendComment() {
        if (comment.trim() === "") {
            setSendStatus("error");
            setSendStatusMessage("Comment field is empty, please input some text and try again");
            return;
        }

        const { error } = await supabase
            .from("comments")
            .insert({ user_id: userId, comment: comment.trim(), patient_id: patient.patient_id });

        if (error) {
            console.error("Failed to send comment:", error.message);
            setSendStatus("error");
            setSendStatusMessage("Failed to send comment, please try again.");
        }
        else {
            setSendStatus("success");
            setSendStatusMessage("Sent comment successfully!");
            loadComments(patient.patient_id, userId);
            setComment("");
        }
    }

    // scroll to the newest comment
    useEffect(() => {
        commentsEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, [comments]);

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

            const { data, error: patientError }=
                await supabase  
                    .from("patient_profile")
                    .select('patient_id, profile_name, session(session_id,date, therapy_metric_measurement, therapy(therapy_name, therapy_metric_name))')
                    .eq("patient_id", mapping.patient_id)
                    .maybeSingle();

            if (patientError || !data){
                setError(patientError?.message || "Patient profile not found.");
                setLoading(false);
                return;
            }

            setPatient(data);
            setUserId(auth.user.id);
            loadComments(data.patient_id, auth.user.id);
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
    <div className="scrollable-card">

    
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
    </div>

    <section className="profile-card">
      <h2>Comments</h2>
      <div className="comments-container">
        {comments.length === 0 && <p className="profile-hint">No comments yet.</p>}
        {comments.map((c, index) => (
          <div className="comment-card" key={index}>
            <div className="comment-content">
              {c.comment}
            </div>
            <p>
              From: <b className={`sent-by ${c.user === "You" ? "you" : ""}`}>{c.user}</b>
            </p>
            <p>{c.date}</p>
          </div>
        ))}
        <div ref={commentsEndRef}></div>
      </div>
      <div className="send-comment">
        <textarea id="comment"
          placeholder="Comment..."
          value={comment}
          onChange={(e) => { setComment(e.target.value); setSendStatusMessage(""); }}></textarea>
        <button type="button" onClick={sendComment}>Send
          <BsPencil style={{ color: 'white', fontSize: '20px', marginLeft: '5px' }} />
        </button>
      </div>
      {sendStatusMessage && (
        <p className={`status-message ${sendStatus}`}>
          {sendStatusMessage}
        </p>
      )}
    </section>
  </main>
);

}

