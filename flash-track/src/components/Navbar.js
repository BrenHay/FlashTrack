import { NavLink, useNavigate } from "react-router-dom"
import { supabase } from "../utils/supabase"
import { Brand, SignOutIcon } from "./AuthIcons"
import "./Navbar.css"

// To add a page to the menu, add it here and add its route in App.js
const LINKS = [
    { to: "/dashboard", label: "Dashboard" },
    { to: "/patient", label: "Patients" },
    { to: "/session", label: "Sessions" },
    { to: "/therapy", label: "Therapies" },
    { to: "/profile", label: "Profile" },
]

export function Navbar() {
    const navigate = useNavigate()

    async function handleSignOut() {
        await supabase.auth.signOut()
        navigate("/")
    }

    return (
        <header className="nav">
            <div className="nav-inner">
                <NavLink to="/dashboard" className="nav-brand" aria-label="FlashTrack home">
                    <Brand/>
                </NavLink>

                {/* NavLink adds the "active" class to whichever page we're on */}
                <nav className="nav-links" aria-label="Main">
                    {LINKS.map((link) => (
                        <NavLink key={link.to} to={link.to} className="nav-link">
                            {link.label}
                        </NavLink>
                    ))}
                </nav>

                <button type="button" className="nav-signout" onClick={handleSignOut}>
                    <SignOutIcon size={18}/>
                    <span>Sign out</span>
                </button>
            </div>
        </header>
    )
}
