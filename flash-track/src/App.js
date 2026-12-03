import './App.css';
import { HashRouter as Router, Routes, Route } from 'react-router-dom'

import { Login } from './pages/login';
import { ForgotPassword } from './pages/forgotPassword';
import { ResetPassword } from './pages/resetPassword';
import { Dashboard } from './pages/dashboard';
import { Patient } from './pages/patient';
import { Session } from './pages/session';
import { Profile } from './pages/profile';
import { Therapy } from './pages/therapy';
import { PatientLogin } from './pages/patientLogin';
import { PatientDashboard } from './pages/patientDashboard';

import { Layout } from './layout';
import { PatientLayout } from "./PatientLayout";
import { ProtectedRoute } from './components/ProtectedRoute';

// expired email links come back as "#error=..." which isn't a real page, so send them to the login page
// (the login page reads the error from the url and shows a message)
if (window.location.hash.startsWith("#error")) {
  window.history.replaceState(null, "", window.location.pathname + window.location.search + "#/")
}

// We wrap all the routes in another route for the Navbar, to add to the navbar you only need to edit
// Navbar.js and add follow the previous code
function App() {
  return( // From what I understand, return just renders html code
    <Router>
      <Routes>
        <Route path="/" element={<Login/>}/>
        <Route path="/patient-login" element={<PatientLogin/>}/>
        <Route path="/forgot-password" element={<ForgotPassword/>}/>
        <Route path="/reset-password" element={<ResetPassword/>}/>
        {/* therapist pages, patients get kicked out of these */}
        <Route element={<ProtectedRoute role="therapist"/>}>
          <Route element={<Layout/>}>
            <Route path="/dashboard" element={<Dashboard/>}/>
            <Route path="/patient" element={<Patient/>}/>
            <Route path="/session" element={<Session/>}/>
            <Route path="/profile" element={<Profile/>}/>
            <Route path="/therapy" element={<Therapy/>}/>
          </Route>
        </Route>
        {/* patient pages, only for logins linked in patient_login */}
        <Route element={<ProtectedRoute role="patient"/>}>
          <Route element={<PatientLayout/>}>
            <Route path="/patient-dashboard" element={<PatientDashboard/>}/>
          </Route>
        </Route>
      </Routes>
    </Router>
  )
}

export default App; // This is only needed for app.js to my knowledge
