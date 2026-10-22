import './App.css';
import { HashRouter as Router, Routes, Route } from 'react-router-dom'

import { Login } from './pages/login';
import { Dashboard } from './pages/dashboard';
import { Patient } from './pages/patient';
import { Session } from './pages/session';
import { Profile } from './pages/profile';
import { Exercise } from './pages/exercise';

import { Layout } from './layout';

import { useEffect } from 'react'
import { supabase } from './utils/supabase'

// We wrap all the routes in another route for the Navbar, to add to the navbar you only need to edit
// Navbar.js and add follow the previous code
function App() {
  useEffect(() => {
    testFetch();
  }, []);

  return( // From what I understand, return just renders html code
    <Router>
      <Routes>
        <Route element={<Layout/>}>
          <Route path="/" element={<Login/>}/>
          <Route path="/dashboard" element={<Dashboard/>}/>
          <Route path="/patient" element={<Patient/>}/>
          <Route path="/session" element={<Session/>}/>
          <Route path="/profile" element={<Profile/>}/>
          <Route path="/exercise" element={<Exercise/>}/>
        </Route>        
      </Routes>
    </Router>
  )
}

async function testFetch(){
  const { data: therapy, error } = await supabase.from("therapy").select("*");

  if (error) {
    console.error("Failed to fetch therapy:", error);
    return;
  }

  console.log(therapy);
}

export default App; // This is only needed for app.js to my knowledge
