import { useEffect, useState } from "react"
import { Navigate, Outlet } from "react-router-dom"
import { supabase } from "../utils/supabase"

// role is "therapist" or "patient"
// therapists have a row in therapist_account, patients have a row in patient_login
const ROLE_TABLE = { therapist: "therapist_account", patient: "patient_login" }
const LOGIN_PAGE = { therapist: "/", patient: "/patient-login" }

export function ProtectedRoute({ role })
{
    const [session, setSession] = useState(undefined) // undefined while checking
    const [allowed, setAllowed] = useState(undefined) // undefined while checking

    useEffect(() => {
        supabase.auth.getSession().then(({ data }) => setSession(data.session))

        const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
            setSession(newSession)
        })

        return () => listener.subscription.unsubscribe()
    }, [])

    // once we know who's logged in, check they have the right role for these pages
    useEffect(() => {
        if (!session) return

        setAllowed(undefined)
        supabase
            .from(ROLE_TABLE[role])
            .select("user_id")
            .eq("user_id", session.user.id)
            .maybeSingle()
            .then(({ data, error }) => {
                // wrong role, sign them out so they land on the right login page
                if (error || !data) supabase.auth.signOut()
                else setAllowed(true)
            })
    }, [session, role])

    if (session === undefined) return null

    if (!session) return <Navigate to={LOGIN_PAGE[role]} replace/>

    if (!allowed) return null

    return <Outlet/>
}
