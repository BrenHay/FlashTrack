import { useEffect, useState } from "react"
import { Navigate, Outlet } from "react-router-dom"
import { supabase } from "../utils/supabase"

// role is "therapist" or "patient"
export function ProtectedRoute({ role })
{
    const [session, setSession] = useState(undefined) // undefined while checking
    const [allowed, setAllowed] = useState(false)

    useEffect(() => {
        supabase.auth.getSession().then(({ data }) => setSession(data.session))

        const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
            setSession(newSession)
        })

        return () => listener.subscription.unsubscribe()
    }, [])

    // check if the logged in user has the right role for these pages
    useEffect(() => {
        async function checkRole()
        {
            if (!session) return

            // therapists are in therapist_account, patients are in patient_login
            let table = "therapist_account"
            if (role === "patient") table = "patient_login"

            const { data } = await supabase
                .from(table)
                .select("user_id")
                .eq("user_id", session.user.id)
                .maybeSingle()

            if (data) setAllowed(true)
            else await supabase.auth.signOut() // wrong role, sign them out
        }

        setAllowed(false)
        checkRole()
    }, [session, role])

    if (session === undefined) return null

    if (!session)
    {
        if (role === "patient") return <Navigate to="/patient-login" replace/>
        return <Navigate to="/" replace/>
    }

    if (!allowed) return null

    return <Outlet/>
}
