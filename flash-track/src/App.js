import './App.css';
import { HashRouter as Router, Routes, Route } from 'react-router-dom'

import { Login } from './pages/login';
import { ForgotPassword } from './pages/forgotPassword';
import { ResetPassword } from './pages/resetPassword';
import { Dashboard } from './pages/dashboard';
import { Patient } from './pages/patient';
import { Session } from './pages/session';
import { Profile } from './pages/profile';
import { Exercise } from './pages/exercise';

import { Layout } from './layout';
import { ProtectedRoute } from './components/ProtectedRoute';

// We wrap all the routes in another route for the Navbar, to add to the navbar you only need to edit
// Navbar.js and add follow the previous code
function App() {
  return( // From what I understand, return just renders html code
    <Router>
      <Routes>
        <Route path="/" element={<Login/>}/>
        <Route path="/forgot-password" element={<ForgotPassword/>}/>
        <Route path="/reset-password" element={<ResetPassword/>}/>
        <Route element={<ProtectedRoute/>}>
          <Route element={<Layout/>}>
            <Route path="/dashboard" element={<Dashboard/>}/>
            <Route path="/patient" element={<Patient/>}/>
            <Route path="/session" element={<Session/>}/>
            <Route path="/profile" element={<Profile/>}/>
            <Route path="/exercise" element={<Exercise/>}/>
          </Route>
        </Route>
      </Routes>
    </Router>
  )
}

export default App; // This is only needed for app.js to my knowledge
