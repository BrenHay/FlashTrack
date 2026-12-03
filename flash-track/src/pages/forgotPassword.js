import { useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { supabase } from "../utils/supabase"
import { isValidEmail } from "./login"
import { BackIcon, KeyIcon, MailIcon } from "../components/AuthIcons"
import "./login.css"

export function ForgotPassword()
{
    // ?patient=1 means they came from the patient login, so send them back there after
    const [searchParams] = useSearchParams()
    const isPatient = searchParams.get("patient") === "1"
    const loginPage = isPatient ? "/patient-login" : "/"

    const [email, setEmail] = useState("")
    const [error, setError] = useState("")
    const [sent, setSent] = useState(false)
    const [loading, setLoading] = useState(false)
    const [resent, setResent] = useState(false)

    async function sendLink()
    {
        setLoading(true)
        // same message either way so people can't check which emails have accounts
        await supabase.auth.resetPasswordForEmail(email.trim(), {
            redirectTo: window.location.origin + window.location.pathname + "#/reset-password" + (isPatient ? "?patient=1" : "")
        })
        setLoading(false)
    }

    async function handleSubmit(e)
    {
        e.preventDefault()
        if (!isValidEmail(email)) return setError("Enter a valid email address")

        await sendLink()
        setSent(true)
    }

    async function handleResend()
    {
        await sendLink()
        setResent(true)
    }

    if (sent)
    {
        return(
            <div className="auth auth-simple">
                <div className="auth-card auth-card-center">
                    <button type="button" className="auth-back" aria-label="Back" onClick={() => { setSent(false); setResent(false) }}>
                        <BackIcon size={22}/>
                    </button>

                    <div className="auth-icon-round"><MailIcon size={40} strokeWidth={1.6}/></div>
                    <h1>Check your email</h1>
                    <p className="auth-subtitle">
                        If an account exists for <strong>{email.trim()}</strong>, you'll get a link to set a new password.
                    </p>
                    <p className="auth-note">The link expires in 1 hour.</p>

                    <Link to={loginPage} className="auth-button auth-button-secondary">Back to sign in</Link>
                    <p className="auth-footer-line">
                        {resent ? "Sent again. Check your spam folder too." : <>Didn't get it? <button type="button" className="auth-link auth-link-button" onClick={handleResend} disabled={loading}>Resend link</button></>}
                    </p>
                </div>
            </div>
        )
    }

    return(
        <div className="auth auth-simple">
            <form className="auth-card" onSubmit={handleSubmit} noValidate>
                <Link to={loginPage} className="auth-back" aria-label="Back to sign in"><BackIcon size={22}/></Link>

                <div className="auth-icon-tile"><KeyIcon size={26}/></div>
                <h1>Reset your password</h1>
                <p className="auth-subtitle">Enter the email you sign in with. We'll send you a link to set a new password.</p>

                <label htmlFor="reset-email" className="auth-label">Email</label>
                <div className={"auth-field" + (error ? " auth-field-error" : "")}>
                    <MailIcon/>
                    <input
                        id="reset-email"
                        type="email"
                        autoComplete="email"
                        placeholder="name@example.com"
                        value={email}
                        onChange={(e) => { setEmail(e.target.value); setError("") }}
                    />
                </div>
                {error && <p className="auth-error">{error}</p>}

                <button type="submit" className="auth-button" disabled={loading}>
                    {loading ? "Sending..." : "Send reset link"}
                </button>

                <p className="auth-footer-line">Remembered it? <Link to={loginPage} className="auth-link">Back to sign in</Link></p>
            </form>
        </div>
    )
}
