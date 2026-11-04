import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { supabase } from "../utils/supabase"
import { CheckIcon, CircleIcon, LockIcon, MailIcon, SignOutIcon, UserIcon } from "../components/AuthIcons"
import "./login.css"
import "./profile.css"

const formatDate = (iso) => iso
    ? new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })
    : "—"

function initials(name, email)
{
    const source = (name || email || "?").trim()
    const parts = source.split(/[\s._@-]+/).filter(Boolean)
    return ((parts[0]?.[0] || "") + (parts[1]?.[0] || "")).toUpperCase() || "?"
}

export function Profile()
{
    const navigate = useNavigate()

    const [user, setUser] = useState(null)
    const [name, setName] = useState("")
    const [savedName, setSavedName] = useState("")
    const [nameStatus, setNameStatus] = useState({})
    const [savingName, setSavingName] = useState(false)

    const [current, setCurrent] = useState("")
    const [next, setNext] = useState("")
    const [confirm, setConfirm] = useState("")
    const [showPassword, setShowPassword] = useState(false)
    const [passwordStatus, setPasswordStatus] = useState({})
    const [savingPassword, setSavingPassword] = useState(false)

    const longEnough = next.length >= 8
    const matches = next.length > 0 && next === confirm

    useEffect(() => {
        async function load()
        {
            const { data } = await supabase.auth.getUser()
            if (!data.user) return

            setUser(data.user)
            let username = data.user.user_metadata?.username || ""

            // therapist_account is the team's table; each row is linked to its login by user_id
            const { data: account } = await supabase
                .from("therapist_account")
                .select("username")
                .eq("user_id", data.user.id)
                .maybeSingle()
            if (account?.username) username = account.username

            setName(username)
            setSavedName(username)
        }

        load()
    }, [])

    async function handleSaveName(e)
    {
        e.preventDefault()

        const trimmed = name.trim()
        if (!trimmed) return setNameStatus({ error: "Enter your name" })
        if (trimmed.length > 60) return setNameStatus({ error: "Keep it under 60 characters" })

        setSavingName(true)
        const { error } = await supabase.auth.updateUser({ data: { username: trimmed } })
        if (!error)
        {
            await supabase.from("therapist_account").update({ username: trimmed }).eq("user_id", user.id)
        }
        setSavingName(false)

        if (error) return setNameStatus({ error: "Couldn't save your name. Try again." })

        setName(trimmed)
        setSavedName(trimmed)
        setNameStatus({ success: "Name saved" })
    }

    async function handleChangePassword(e)
    {
        e.preventDefault()

        if (!current) return setPasswordStatus({ error: "Enter your current password" })
        if (!longEnough) return setPasswordStatus({ error: "New password needs at least 8 characters" })
        if (!matches) return setPasswordStatus({ error: "New passwords don't match" })
        if (next === current) return setPasswordStatus({ error: "Pick a password different from your current one" })

        setSavingPassword(true)

        // Re-check the current password so someone at an unlocked computer can't change it
        const { error: wrongCurrent } = await supabase.auth.signInWithPassword({ email: user.email, password: current })
        if (wrongCurrent)
        {
            setSavingPassword(false)
            return setPasswordStatus({ error: "Your current password is incorrect" })
        }

        const { error } = await supabase.auth.updateUser({ password: next })
        setSavingPassword(false)

        if (error) return setPasswordStatus({ error: "Couldn't change your password. Try again." })

        setCurrent("")
        setNext("")
        setConfirm("")
        setPasswordStatus({ success: "Password changed" })
    }

    async function handleSignOut()
    {
        await supabase.auth.signOut()
        navigate("/")
    }

    if (!user) return <div className="profile"><p className="profile-loading">Loading your profile…</p></div>

    return(
        <div className="profile">
            <header className="profile-header">
                <div className="profile-avatar" aria-hidden="true">{initials(savedName, user.email)}</div>
                <div className="profile-header-text">
                    <h1>{savedName || "Your profile"}</h1>
                    <p>{user.email}</p>
                </div>
            </header>

            <section className="profile-card" aria-labelledby="details-title">
                <div className="profile-card-title">
                    <UserIcon/>
                    <h2 id="details-title">Personal details</h2>
                </div>

                <form onSubmit={handleSaveName} noValidate className="profile-form">
                    <label htmlFor="profile-name" className="auth-label">Name</label>
                    <div className={"auth-field" + (nameStatus.error ? " auth-field-error" : "")}>
                        <input
                            id="profile-name"
                            type="text"
                            autoComplete="name"
                            placeholder="How your name appears in FlashTrack"
                            value={name}
                            onChange={(e) => { setName(e.target.value); setNameStatus({}) }}
                        />
                    </div>

                    <label htmlFor="profile-email" className="auth-label auth-label-spaced">Email</label>
                    <div className="auth-field profile-field-locked">
                        <MailIcon/>
                        <input id="profile-email" type="email" value={user.email} readOnly aria-describedby="email-hint"/>
                    </div>
                    <p id="email-hint" className="profile-hint">Your email is your sign-in. Ask your administrator to change it.</p>

                    {nameStatus.error && <p className="auth-error">{nameStatus.error}</p>}
                    {nameStatus.success && <p className="profile-success" role="status">{nameStatus.success}</p>}

                    <button type="submit" className="auth-button profile-button" disabled={savingName || name.trim() === savedName}>
                        {savingName ? "Saving…" : "Save changes"}
                    </button>
                </form>
            </section>

            <section className="profile-card" aria-labelledby="password-title">
                <div className="profile-card-title">
                    <LockIcon/>
                    <h2 id="password-title">Password</h2>
                </div>

                <form onSubmit={handleChangePassword} noValidate className="profile-form">
                    <label htmlFor="current-password" className="auth-label">Current password</label>
                    <div className="auth-field">
                        <input
                            id="current-password"
                            type={showPassword ? "text" : "password"}
                            autoComplete="current-password"
                            value={current}
                            onChange={(e) => { setCurrent(e.target.value); setPasswordStatus({}) }}
                        />
                        <button
                            type="button"
                            className="auth-toggle"
                            aria-label={showPassword ? "Hide passwords" : "Show passwords"}
                            onClick={() => setShowPassword(!showPassword)}
                        >
                            {showPassword ? "Hide" : "Show"}
                        </button>
                    </div>

                    <label htmlFor="new-password" className="auth-label auth-label-spaced">New password</label>
                    <div className="auth-field">
                        <input
                            id="new-password"
                            type={showPassword ? "text" : "password"}
                            autoComplete="new-password"
                            placeholder="At least 8 characters"
                            value={next}
                            onChange={(e) => { setNext(e.target.value); setPasswordStatus({}) }}
                        />
                    </div>

                    <label htmlFor="confirm-password" className="auth-label auth-label-spaced">Confirm new password</label>
                    <div className="auth-field">
                        <input
                            id="confirm-password"
                            type={showPassword ? "text" : "password"}
                            autoComplete="new-password"
                            placeholder="Type it again"
                            value={confirm}
                            onChange={(e) => { setConfirm(e.target.value); setPasswordStatus({}) }}
                        />
                    </div>

                    <ul className="auth-checks">
                        <li className={longEnough ? "auth-check-ok" : ""}>{longEnough ? <CheckIcon/> : <CircleIcon/>} At least 8 characters</li>
                        <li className={matches ? "auth-check-ok" : ""}>{matches ? <CheckIcon/> : <CircleIcon/>} Both new passwords match</li>
                    </ul>

                    {passwordStatus.error && <p className="auth-error">{passwordStatus.error}</p>}
                    {passwordStatus.success && <p className="profile-success" role="status">{passwordStatus.success}</p>}

                    <button type="submit" className="auth-button profile-button" disabled={savingPassword}>
                        {savingPassword ? "Changing…" : "Change password"}
                    </button>
                </form>
            </section>

            <section className="profile-card" aria-labelledby="account-title">
                <div className="profile-card-title">
                    <SignOutIcon/>
                    <h2 id="account-title">Account</h2>
                </div>

                <dl className="profile-facts">
                    <div><dt>Member since</dt><dd>{formatDate(user.created_at)}</dd></div>
                    <div><dt>Last sign-in</dt><dd>{formatDate(user.last_sign_in_at)}</dd></div>
                </dl>

                <button type="button" className="auth-button auth-button-secondary profile-button" onClick={handleSignOut}>
                    Sign out
                </button>
            </section>
        </div>
    )
}
