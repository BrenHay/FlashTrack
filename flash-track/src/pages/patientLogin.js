import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { supabase, setRememberMe } from "../utils/supabase"
import { Brand, KeyIcon, LockIcon, MailIcon, ShieldIcon } from "../components/AuthIcons"
import "./login.css"

const heroPhoto = process.env.PUBLIC_URL + "/akron-childrens.jpg"
const ADMIN_EMAIL = "[ADMIN EMAIL]"

export const isValidPatientEmail = (email) => /^\S+@\S+\.\S+$/.test(email.trim())

export function PatientLogin()
{
    const navigate = useNavigate()

    const [signingUp, setSigningUp] = useState(false) // false = sign in, true = create account
    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")
    const [code, setCode] = useState("")
    const [showPassword, setShowPassword] = useState(false)
    const [remember, setRemember] = useState(true)
    const [errors, setErrors] = useState({})
    const [message, setMessage] = useState("")
    const [loading, setLoading] = useState(false)

    function validate()
    {
        const found = {}
        if (!isValidPatientEmail(email)) found.email = "Enter a valid email address"
        if (!password) found.password = "Enter your password"
        if (signingUp && password && password.length < 8) found.password = "Use at least 8 characters"
        if (signingUp && !code.trim()) found.code = "Enter the invite code from your therapist"
        return found
    }

    function switchMode()
    {
        setSigningUp(!signingUp)
        setErrors({})
        setMessage("")
    }

    // checks the login is linked to a patient, then goes to their dashboard
    async function goToDashboard(userId)
    {
        const { data: mapping, error: mappingError } = await supabase
            .from("patient_login")
            .select("patient_id")
            .eq("user_id", userId)
            .maybeSingle()

        if (mappingError || !mapping)
        {
            await supabase.auth.signOut()
            setErrors({
                form: mappingError
                    ? "Couldn't verify this patient account. Try again."
                    : "This account is not linked to a patient.",
            })
            return
        }

        navigate("/patient-dashboard")
    }

    async function handleSignIn()
    {
        const { data, error } = await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
        })

        if (error)
        {
            setErrors({ form: "Wrong email or password. Try again." })
            return
        }

        await goToDashboard(data.user.id)
    }

    async function handleSignUp()
    {
        // check the code first so people don't make an account that can't be linked
        const { data: valid, error: codeError } = await supabase.rpc("invite_code_valid", { code: code.trim() })

        if (codeError || !valid)
        {
            setErrors({ code: "That invite code doesn't work or was already used. Ask your therapist for it again." })
            return
        }

        // the database links the account to the patient using this code
        const { data, error } = await supabase.auth.signUp({
            email: email.trim(),
            password,
            options: { data: { invite_code: code.trim() } },
        })

        if (error)
        {
            setErrors({ form: "Couldn't create your account. This email might already have one." })
            return
        }

        // if email confirmation is on there's no session yet
        if (!data.session)
        {
            setSigningUp(false)
            setPassword("")
            setMessage("Account created! Check your email to confirm it, then sign in.")
            return
        }

        await goToDashboard(data.user.id)
    }

    async function handleSubmit(e)
    {
        e.preventDefault()

        const found = validate()
        setErrors(found)
        setMessage("")
        if (Object.keys(found).length > 0) return

        setLoading(true)
        setRememberMe(remember)
        if (signingUp) await handleSignUp()
        else await handleSignIn()
        setLoading(false)
    }

    // text for the main button
    let buttonText = "Sign in"
    if (signingUp) buttonText = "Create account"
    if (loading && signingUp) buttonText = "Creating account..."
    if (loading && !signingUp) buttonText = "Signing in..."

    return(
        <div className="auth auth-split">
            <div className="auth-hero" style={{ backgroundImage: `url(${heroPhoto})` }}>
                <Brand/>
                <div className="auth-hero-caption">
                    <p className="auth-hero-title">Therapy session tracking</p>
                    <p>Log sessions, follow patient progress, and keep therapy plans in one place.</p>
                </div>
            </div>

            <div className="auth-panel">
                <form className="auth-card" onSubmit={handleSubmit} noValidate>
                    <h1>Patient Portal</h1>
                    <p className="auth-subtitle">
                        {signingUp ? "Create your account with the invite code from your therapist" : "View your progress and add comments"}
                    </p>

                    {message && <p className="auth-success" role="status">{message}</p>}

                    <label htmlFor="email" className="auth-label">Email</label>
                    <div className={"auth-field" + (errors.email ? " auth-field-error" : "")}>
                        <MailIcon/>
                        <input
                            id="email"
                            type="email"
                            autoComplete="email"
                            placeholder="name@example.com"
                            value={email}
                            onChange={(e) => { setEmail(e.target.value); setErrors({}) }}
                        />
                    </div>
                    {errors.email && <p className="auth-error">{errors.email}</p>}

                    <div className="auth-label-row">
                        <label htmlFor="password" className="auth-label">Password</label>
                        {!signingUp && <Link to="/forgot-password?patient=1" className="auth-link">Forgot password?</Link>}
                    </div>
                    <div className={"auth-field" + (errors.password ? " auth-field-error" : "")}>
                        <LockIcon/>
                        <input
                            id="password"
                            type={showPassword ? "text" : "password"}
                            autoComplete={signingUp ? "new-password" : "current-password"}
                            placeholder={signingUp ? "At least 8 characters" : "Your password"}
                            value={password}
                            onChange={(e) => { setPassword(e.target.value); setErrors({}) }}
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
                    {errors.password && <p className="auth-error">{errors.password}</p>}

                    {signingUp && (
                        <>
                            <label htmlFor="invite-code" className="auth-label auth-label-spaced">Invite code</label>
                            <div className={"auth-field" + (errors.code ? " auth-field-error" : "")}>
                                <KeyIcon/>
                                <input
                                    id="invite-code"
                                    type="text"
                                    autoComplete="off"
                                    placeholder="Code from your therapist"
                                    value={code}
                                    onChange={(e) => { setCode(e.target.value); setErrors({}) }}
                                />
                            </div>
                            {errors.code && <p className="auth-error">{errors.code}</p>}
                        </>
                    )}

                    <label className="auth-check">
                        <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)}/>
                        Keep me signed in
                    </label>

                    {errors.form && <p className="auth-error auth-error-form" role="alert">{errors.form}</p>}

                    <button type="submit" className="auth-button" disabled={loading}>
                        {buttonText}
                    </button>

                    <div className="auth-footer">
                        <p>
                            {signingUp ? "Already have an account? " : "Got an invite code? "}
                            <button type="button" className="auth-link auth-link-button" onClick={switchMode}>
                                {signingUp ? "Sign in" : "Create your account"}
                            </button>
                        </p>
                        <p>Are you a therapist? <Link to="/" className="auth-link">Log in here</Link></p>
                        <p>Need help? <a href={`mailto:${ADMIN_EMAIL}`} className="auth-link">Contact your administrator</a></p>
                        <p className="auth-footnote"><ShieldIcon/> Authorized users only</p>
                    </div>
                </form>
            </div>
        </div>
    )
}
