import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { supabase, setRememberMe } from "../utils/supabase"
import { Brand, LockIcon, MailIcon, ShieldIcon } from "../components/AuthIcons"
import "./login.css"

const heroPhoto = process.env.PUBLIC_URL + "/akron-childrens.jpg"
const ADMIN_EMAIL = "[ADMIN EMAIL]"

export const isValidPatientEmail = (email) => /^\S+@\S+\.\S+$/.test(email.trim())

export function PatientLogin()
{
    const navigate = useNavigate()

    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")
    const [showPassword, setShowPassword] = useState(false)
    const [remember, setRemember] = useState(true)
    const [errors, setErrors] = useState({})
    const [loading, setLoading] = useState(false)

    function validate()
    {
        const found = {}
        if (!isValidPatientEmail(email)) found.email = "Enter a valid email address"
        if (!password) found.password = "Enter your password"
        return found
    }

    async function handleSubmit(e)
    {
        e.preventDefault()

        const found = validate()
        setErrors(found)
        if (Object.keys(found).length > 0) return

        setLoading(true)
        setRememberMe(remember)
        const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
})
setLoading(false)

if (error)
{
    setErrors({ form: "Wrong email or password. Try again." })
    return
}

    const { data: mapping, error: mappingError } = await supabase
        .from("patient_login")
        .select("patient_id")
        .eq("user_id", data.user.id)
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
                    <p className="auth-subtitle">View your profile and add comments</p>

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
                        <Link to="/forgot-password" className="auth-link">Forgot password?</Link>
                    </div>
                    <div className={"auth-field" + (errors.password ? " auth-field-error" : "")}>
                        <LockIcon/>
                        <input
                            id="password"
                            type={showPassword ? "text" : "password"}
                            autoComplete="current-password"
                            placeholder="Your password"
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

                    <label className="auth-check">
                        <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)}/>
                        Keep me signed in
                    </label>

                    {errors.form && <p className="auth-error auth-error-form" role="alert">{errors.form}</p>}

                    <button type="submit" className="auth-button" disabled={loading}>
                        {loading ? "Signing in..." : "Sign in"}
                    </button>

                    <div className="auth-footer">
                        <p>Need an account? <a href={`mailto:${ADMIN_EMAIL}`} className="auth-link">Contact your administrator</a></p>
                        <p className="auth-footnote"><ShieldIcon/> Authorized users only</p>
                    </div>
                </form>
            </div>
        </div>
    )
}
