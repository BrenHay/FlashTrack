import { useEffect, useRef, useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { supabase } from "../utils/supabase"
import { UserIcon } from "../components/AuthIcons"
import { ProgressChart } from "../components/ProgressChart"
import { BsPencil } from "react-icons/bs";
import "./login.css"
import "./profile.css"
import "./patient.css"

// show the patient's name, or part of their ID if they don't have one
const shortId = (id) => id.slice(0, 8)
const displayName = (p) => p.profile_name?.trim() || `Patient ${shortId(p.patient_id)}`

const initials = (p) => {
    const name = p.profile_name?.trim()
    if (!name) return p.patient_id.slice(0, 2).toUpperCase()
    const words = name.split(/\s+/)
    return (words[0][0] + (words.length > 1 ? words[words.length - 1][0] : "")).toUpperCase()
}

// sort A to Z, patients with no name go last
const byName = (a, b) => {
    const an = a.profile_name?.trim(), bn = b.profile_name?.trim()
    if (an && bn) return an.localeCompare(bn, undefined, { sensitivity: "base" })
    if (an) return -1
    if (bn) return 1
    return a.patient_id.localeCompare(b.patient_id)
}

const formatDate = (value) => {
    // dates come in as YYYY-MM-DD, doing it this way stops it showing the day before
    const [y, m, d] = String(value).split("-").map(Number)
    const date = y && m && d ? new Date(y, m - 1, d) : new Date(value)
    return isNaN(date) ? value : date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })
}

const newestFirst = (a, b) => String(b.date).localeCompare(String(a.date))

export function Patient() {
    const navigate = useNavigate()
    const [searchParams, setSearchParams] = useSearchParams()
    const addInputRef = useRef(null)

    const [userId, setUserId] = useState(null)
    const [patients, setPatients] = useState(null) // null while loading
    const [loadError, setLoadError] = useState("")
    const [adding, setAdding] = useState(false)
    const [status, setStatus] = useState({})
    const [openId, setOpenId] = useState(null)
    const [copiedId, setCopiedId] = useState(null)
    const [newName, setNewName] = useState("")
    const [newNameError, setNewNameError] = useState("")
    const [rename, setRename] = useState({})
    const [confirmDelete, setConfirmDelete] = useState({})

    const [detailDisplay, setDetailDisplay] = useState("details");
    const [comments, setComments] = useState([{ user: "", comment: "", date: "" }]);
    const [comment, setComment] = useState("");
    const [sendStatus, setSendStatus] = useState("");
    const [sendStatusMessage, setSendStatusMessage] = useState("");
    const commentsEndRef = useRef(null);

    async function loadPatients(id) {
        const { data, error } = await supabase
            .from("patient_profile")
            .select("patient_id, profile_name, session(session_id, date, therapy_metric_measurement, therapy(therapy_name, therapy_metric_name))")
            .eq("therapist_id", id)

        if (error) {
            console.error("Error loading patients:", error.message)
            setLoadError("Couldn't load your patients. Try refreshing the page.")
            setPatients([])
            return
        }

        setLoadError("")
        setPatients(data.map((p) => ({ ...p, session: [...(p.session || [])].sort(newestFirst) })).sort(byName))
    }

    // We pass in the patient so we can get their name and patient_id
    async function loadComments(patient) {
        var id = patient.patient_id;
        const { data, error } = await supabase
            .from("comments")
            .select("*")
            .eq("patient_id", id);

        if (error) {
            console.error("Error loading comments:", error.message);
            setComments([]);
            return;
        }
        // Then when mapping the data, check the ID and either have it be "You" or the patients name
        setComments(data.map((c) => ({
            user: c.user_id === userId ? "You" : displayName(patient),
            comment: c.comment, date: new Date(c.created_at).toLocaleString()
        })));
        console.log(data);
    }

    async function sendComment(patient) {
        var id = patient.patient_id;
        console.log(patient);
        // Quick check to see if the comment field is empty
        if (comment === "") {
            setSendStatus("error");
            setSendStatusMessage("Comment field is empty, please input some text and try again");
            return;
        }
        // Fill in data for comments
        var value = { user_id: userId, comment: comment, patient_id: id }
        // Then insert
        const { error } = await supabase
            .from("comments")
            .insert(value)

        if (error) {
            console.error("Failed to send comment:", error.message);
            setSendStatus("error");
            setSendStatusMessage("Failed to send comment, please try again.");
        }
        else {
            console.log("Sent comment successfully");
            setSendStatus("success");
            setSendStatusMessage("Sent comment successfully!");
            loadComments(patient);
            setComment("");
        }
    }

    useEffect(() => {
        async function load() {
            const { data } = await supabase.auth.getUser()
            if (!data.user) return
            setUserId(data.user.id)
            loadPatients(data.user.id)
        }

        load()
    }, [])

    // This is used to scroll to the bottom of the comments when "Comments" is selected
    useEffect(() => {
        commentsEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [comments]);

    // for the links from the dashboard (?open=id, &remove=1, ?add=1)
    // clear the url after so refreshing doesn't do it again
    useEffect(() => {
        if (patients === null || searchParams.size === 0) return

        const patient = patients.find((p) => p.patient_id === searchParams.get("open"))
        if (patient) {
            setOpenId(patient.patient_id)
            setRename({ id: patient.patient_id, value: patient.profile_name || "" })
            setConfirmDelete(searchParams.get("remove") ? { id: patient.patient_id } : {})
            requestAnimationFrame(() => document.getElementById(`patient-${patient.patient_id}`)?.scrollIntoView({ block: "start", behavior: "smooth" }))
        }
        if (searchParams.get("add")) addInputRef.current?.focus()

        setSearchParams({}, { replace: true })
    }, [patients, searchParams, setSearchParams])

    async function handleAddPatient(e) {
        e.preventDefault()
        setStatus({})

        const name = newName.trim()
        if (!name) return setNewNameError("Enter the patient's name")

        setAdding(true)

        const patientId = crypto.randomUUID()
        const { error } = await supabase
            .from("patient_profile")
            .insert({ patient_id: patientId, therapist_id: userId, profile_name: name })

        setAdding(false)

        if (error) {
            console.error("Error adding patient:", error.message)
            return setStatus({ error: "Couldn't add the patient. Try again." })
        }

        setNewName("")
        setStatus({ success: `${name} added` })
        setOpenId(patientId)
        setRename({ id: patientId, value: name })
        loadPatients(userId)
    }

    function toggleOpen(p, open) {
        setOpenId(open ? null : p.patient_id)
        setRename(open ? {} : { id: p.patient_id, value: p.profile_name || "" })
        setConfirmDelete({})
    }

    async function handleDelete(p) {
        setConfirmDelete({ id: p.patient_id, deleting: true })
        setStatus({})

        // their sessions get deleted too (cascade in the database)
        const { data, error } = await supabase
            .from("patient_profile")
            .delete()
            .eq("patient_id", p.patient_id)
            .select("patient_id")

        if (error || !data?.length) {
            if (error) console.error("Error deleting patient:", error.message)
            return setConfirmDelete({ id: p.patient_id, error: "Couldn't delete this patient. Try again." })
        }

        setConfirmDelete({})
        setOpenId(null)
        setRename({})
        setStatus({ success: `${displayName(p)} deleted` })
        loadPatients(userId)
    }

    async function handleRename(e, p) {
        e.preventDefault()

        const name = rename.value.trim()
        if (!name) return setRename({ ...rename, error: "Enter the patient's name" })
        if (name === (p.profile_name || "").trim()) return setRename({ ...rename, error: "", saved: false })

        setRename({ ...rename, saving: true, error: "" })

        const { error } = await supabase
            .from("patient_profile")
            .update({ profile_name: name })
            .eq("patient_id", p.patient_id)

        if (error) {
            console.error("Error renaming patient:", error.message)
            return setRename({ ...rename, saving: false, error: "Couldn't save the name. Try again." })
        }

        setRename({ id: p.patient_id, value: name, saved: true })
        loadPatients(userId)
    }

    async function handleCopy(id) {
        try {
            await navigator.clipboard.writeText(id)
            setCopiedId(id)
            setTimeout(() => setCopiedId((current) => (current === id ? null : current)), 2000)
        }
        catch {
            setStatus({ error: "Couldn't copy. Select the ID and copy it yourself." })
        }
    }

    if (patients === null) return <div className="profile"><p className="profile-loading">Loading your patients...</p></div>

    return (
        <div className="profile patient-page">
            <header className="patient-top">
                <h1>Patients</h1>
                <p>{patients.length === 1 ? "1 patient" : `${patients.length} patients`}</p>
            </header>

            <form className="profile-card patient-add-form" onSubmit={handleAddPatient} noValidate>
                <label htmlFor="new-patient-name" className="auth-label">Add a patient</label>
                <div className="patient-add-row">
                    <div className={"auth-field" + (newNameError ? " auth-field-error" : "")}>
                        <input
                            id="new-patient-name"
                            ref={addInputRef}
                            type="text"
                            autoComplete="off"
                            placeholder="John Smith"
                            value={newName}
                            aria-invalid={Boolean(newNameError)}
                            aria-describedby={newNameError ? "new-patient-error" : undefined}
                            onChange={(e) => { setNewName(e.target.value); setNewNameError("") }}
                        />
                    </div>
                    <button type="submit" className="auth-button patient-add" disabled={adding || !userId}>
                        {adding ? "Adding..." : "+ Add patient"}
                    </button>
                </div>
                {newNameError && <p id="new-patient-error" className="auth-error patient-field-error">{newNameError}</p>}
            </form>

            {status.error && <p className="auth-error">{status.error}</p>}
            {status.success && <p className="profile-success" role="status">{status.success}</p>}
            {loadError && <p className="auth-error">{loadError}</p>}

            {patients.length === 0 && !loadError && (
                <section className="profile-card patient-empty">
                    <UserIcon size={28} />
                    <h2>No patients yet</h2>
                    <p>Type a name above to add your first patient.</p>
                </section>
            )}

            {patients.map((p) => {
                const open = openId === p.patient_id
                const last = p.session[0]

                return (
                    <section key={p.patient_id} id={`patient-${p.patient_id}`} className="profile-card patient-item">
                        <button
                            type="button"
                            className="patient-row"
                            aria-expanded={open}
                            onClick={() => { toggleOpen(p, open); loadComments(p); }}
                        >
                            <span className="profile-avatar patient-avatar" aria-hidden="true">{initials(p)}</span>
                            <span className="patient-row-text">
                                <strong>{displayName(p)}</strong>
                                <span>
                                    {p.session.length === 1 ? "1 session" : `${p.session.length} sessions`}
                                    {last && ` · last on ${formatDate(last.date)}`}
                                </span>
                            </span>
                            <span className={"patient-chevron" + (open ? " patient-chevron-open" : "")} aria-hidden="true">›</span>
                        </button>

                        {open && (
                            <div className="patient-details">
                                <div className="detail-nav">
                                    <button type="button"
                                        className={`detail-nav ${detailDisplay === "details" ? "active" : ""}`}
                                        onClick={() => setDetailDisplay("details")}>
                                        Details
                                    </button>
                                    <button type="button"
                                        className={`detail-nav ${detailDisplay === "comments" ? "active" : ""}`}
                                        onClick={() => {
                                            setDetailDisplay("comments");
                                            loadComments(p);
                                        }}>
                                        Comments
                                    </button>
                                </div>

                                {detailDisplay === "details" && (
                                    <>
                                        <form className="patient-rename" onSubmit={(e) => handleRename(e, p)} noValidate>
                                            <label htmlFor={`name-${p.patient_id}`} className="patient-label">Name</label>
                                            <div className="patient-add-row">
                                                <div className={"auth-field" + (rename.error ? " auth-field-error" : "")}>
                                                    <input
                                                        id={`name-${p.patient_id}`}
                                                        type="text"
                                                        autoComplete="off"
                                                        placeholder="Add this patient's name"
                                                        value={rename.id === p.patient_id ? rename.value : ""}
                                                        aria-invalid={Boolean(rename.error)}
                                                        aria-describedby={rename.error ? `name-error-${p.patient_id}` : undefined}
                                                        onChange={(e) => setRename({ id: p.patient_id, value: e.target.value })}
                                                    />
                                                </div>
                                                <button type="submit" className="auth-button auth-button-secondary patient-add" disabled={rename.saving}>
                                                    {rename.saving ? "Saving..." : "Save"}
                                                </button>
                                            </div>
                                            {rename.error && <p id={`name-error-${p.patient_id}`} className="auth-error patient-field-error">{rename.error}</p>}
                                            {rename.saved && <p className="profile-success patient-field-error" role="status">Name saved</p>}
                                        </form>
                                        <p className="patient-label patient-label-spaced">Patient ID</p>
                                        <div className="patient-id-row">
                                            <code>{p.patient_id}</code>
                                            <button type="button" className="patient-link" onClick={() => handleCopy(p.patient_id)}>
                                                {copiedId === p.patient_id ? "Copied" : "Copy"}
                                            </button>
                                        </div>
                                     
                                            {p.session.length > 0 && (
                                                <>
                                                    <p className="patient-label patient-label-spaced">Progress</p>
                                                    <ProgressChart sessions={p.session} />
                                                </>
                                            )}
                                        
                                                                     
                                        <p className="patient-label patient-label-spaced">Sessions</p>
                                        <div className="scrollable-card">  
                                        {p.session.length === 0 ? (
                                            <p className="profile-hint">No sessions yet.</p>
                                        ) : (
                                            <ul className="patient-sessions">
                                                {p.session.map((s) => (
                                                    <li key={s.session_id}>
                                                        <span className="patient-session-date">{formatDate(s.date)}</span>
                                                        <span className="patient-session-therapy">{s.therapy?.therapy_name || "Unknown therapy"}</span>
                                                        <span className="patient-session-metric">
                                                            {s.therapy_metric_measurement}
                                                            {s.therapy?.therapy_metric_name && ` ${s.therapy.therapy_metric_name}`}
                                                        </span>
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                        </div>

                                        <button type="button" className="auth-button auth-button-secondary profile-button" onClick={() => navigate(`/session?patient=${p.patient_id}`)}>
                                            Create a session
                                        </button>

                                        {confirmDelete.id === p.patient_id ? (
                                            <div className="patient-delete-confirm" role="alertdialog" aria-labelledby={`delete-title-${p.patient_id}`}>
                                                <p id={`delete-title-${p.patient_id}`}>
                                                    <strong>Delete {displayName(p)}?</strong>{" "}
                                                    {p.session.length === 0
                                                        ? "This can't be undone."
                                                        : `This also deletes their ${p.session.length === 1 ? "1 session" : `${p.session.length} sessions`} and can't be undone.`}
                                                </p>
                                                {confirmDelete.error && <p className="auth-error">{confirmDelete.error}</p>}
                                                <div className="patient-delete-actions">
                                                    <button type="button" className="auth-button auth-button-secondary patient-add" onClick={() => setConfirmDelete({})} disabled={confirmDelete.deleting}>
                                                        Cancel
                                                    </button>
                                                    <button type="button" className="auth-button patient-add patient-delete-button" onClick={() => handleDelete(p)} disabled={confirmDelete.deleting}>
                                                        {confirmDelete.deleting ? "Deleting..." : "Delete"}
                                                    </button>
                                                </div>
                                            </div>
                                        ) : (
                                            <button type="button" className="patient-link patient-delete-link" onClick={() => setConfirmDelete({ id: p.patient_id })}>
                                                Delete patient
                                            </button>
                                        )}
                                    </>
                                )}
                                {detailDisplay === "comments" && (
                                    <>

                                        <div className="comments-container">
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
                                                type="text"
                                                value={comment}
                                                onChange={(e) => { setComment(e.target.value) }}></textarea>
                                            <button onClick={(() => sendComment(p))}>Send
                                                <BsPencil style={{ color: 'white', fontSize: '20px', marginLeft: '5px' }} />
                                            </button>
                                        </div>
                                        {sendStatusMessage && (
                                            <>
                                                <p className={`status-message ${sendStatus}`}>
                                                    {sendStatusMessage}
                                                </p>
                                            </>
                                        )}
                                    </>
                                )}

                            </div>
                        )}
                    </section>
                )
            })}
        </div>
    )
}
