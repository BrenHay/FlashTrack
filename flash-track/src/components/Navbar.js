import { Link } from "react-router-dom"

export function Navbar() {
    return (
        <>
            <Link to="/">Login</Link>
            <Link to="/dashboard">Dashboard</Link>
            <Link to="/patient">Patient</Link>
            <Link to="/session">Session</Link>
            <Link to="/profile">Profile</Link>
            <Link to="/exercise">Exercise</Link>
        </>
    )
}