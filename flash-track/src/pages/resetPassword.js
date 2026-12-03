import { useEffect, useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { supabase } from "../utils/supabase"
import { CheckIcon, CircleIcon, LockIcon } from "../components/AuthIcons"
import "./login.css"

export function ResetPassword()
{
    const navigate = useNavigate()
    const [searchParams] = useSearchParams()
    const isPatient = searchParams.get("patient") === "1"

    const [ready, setReady] = useState(undefined) // undefined while checking
    const [password, setPassword] = useState("")
    const [confirm, setConfirm] = useState("")
    const [showPassword, setShowPassword] = useState(false)
    const [error, setError] = useState("")
    const [done, setDone] = useState(false)
    const [loading, setLoading] = useState(false)

    const longEnough = password.length >= 8
    const matches = password.length > 0 && password === confirm

    useEffect(() => {
        const timer = setTimeout(async () => {
            const { data } = await supabase.auth.getSession()
            setReady(!!data.session)
        }, 800)

        return () => clearTimeout(timer)
    }, [])

    async function handleSubmit(e)
    {
        e.preventDefault()

        if (!longEnough) return setError("Use at least 8 characters")
        if (!matches) return setError("Passwords don't match")

        setLoading(true)
        const { error } = await supabase.auth.updateUser({ password })
        setLoading(false)

        if (error) return setError("Couldn't update your password. Request a new reset link and try again.")

        await supabase.auth.signOut()
        setDone(true)
    }

    function backToLogin()
    {
        window.history.replaceState(null, "", window.location.pathname)
        navigate(isPatient ? "/patient-login" : "/")
    }

    return(
        <div className="auth auth-simple">
            <div className="auth-card">
                <div className="auth-icon-tile"><LockIcon size={26}/></div>
                <h1>Set a new password</h1>

                {ready === undefined && <p className="auth-subtitle">Checking your reset link...</p>}

                {ready === false && (
                    <>
                        <p className="auth-subtitle">
                            This reset link has expired or was already used. Open the newest link from your email,
                            or request a new one.
                        </p>
                        <button type="button" className="auth-button" onClick={() => navigate(isPatient ? "/forgot-password?patient=1" : "/forgot-password")}>Request a new link</button>
                        <p className="auth-footer-line"><button type="button" className="auth-link auth-link-button" onClick={backToLogin}>Back to sign in</button></p>
                    </>
                )}

                {ready && done && (
                    <>
                        <p className="auth-success" role="status">Password updated. Sign in with your new password.</p>
                        <button type="button" className="auth-button" onClick={backToLogin}>Go to sign in</button>
                    </>
                )}

                {ready && !done && (
                    <form onSubmit={handleSubmit} noValidate className="auth-form">
                        <p className="auth-subtitle">Choose a password you don't use anywhere else.</p>

                        <label htmlFor="new-password" className="auth-label">New password</label>
                        <div className="auth-field">
                            <input
                                id="new-password"
                                type={showPassword ? "text" : "password"}
                                autoComplete="new-password"
                                placeholder="At least 8 characters"
                                value={password}
                                onChange={(e) => { setPassword(e.target.value); setError("") }}
                            />
                            <button
                                type="button"
                                className="auth-toggle"
                                aria-label={showPassword ? "Hide password" : "Show password"}
                                onClick={() => setShowPassword(!showPassword)}
                            >
                                {showPassword ? "Hide" : "Show"}
                            </button>
                        </div>

                        <label htmlFor="confirm-password" className="auth-label auth-label-spaced">Confirm new password</label>
                        <div className="auth-field">
                            <input
                                id="confirm-password"
                                type={showPassword ? "text" : "password"}
                                autoComplete="new-password"
                                placeholder="Type it again"
                                value={confirm}
                                onChange={(e) => { setConfirm(e.target.value); setError("") }}
                            />
                        </div>

                        <ul className="auth-checks">
                            <li className={longEnough ? "auth-check-ok" : ""}>{longEnough ? <CheckIcon/> : <CircleIcon/>} At least 8 characters</li>
                            <li className={matches ? "auth-check-ok" : ""}>{matches ? <CheckIcon/> : <CircleIcon/>} Both passwords match</li>
                        </ul>

                        {error && <p className="auth-error">{error}</p>}

                        <button type="submit" className="auth-button" disabled={loading}>
                            {loading ? "Saving..." : "Save new password"}
                        </button>
                    </form>
                )}
            </div>
        </div>
    )
}
