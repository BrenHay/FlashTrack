import { Link, useNavigate } from "react-router-dom"
import { supabase } from "../utils/supabase"

export function Navbar() {
    const navigate = useNavigate()

    async function handleSignOut() {
        await supabase.auth.signOut()
        navigate("/")
    }

    return (
        <>
            <Link to="/dashboard">Dashboard</Link>
            <Link to="/patient">Patient</Link>
            <Link to="/session">Session</Link>
            <Link to="/profile">Profile</Link>
            <Link to="/exercise">Exercise</Link>
            <button type="button" onClick={handleSignOut}>Sign out</button>
        </>
    )
}
