// src/LoginPage.js
import React, { useState } from 'react';
import Parse from 'parse'; 

function LoginPage({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false); 
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (isSignUp) {
      // --- Handle Registration ---
      const user = new Parse.User();
      user.set("username", email);
      user.set("email", email);
      user.set("password", password);
      user.set("role", "Citizen"); 
      try {
        await user.signUp();
        alert("Success! Please log in.");
        setIsSignUp(false);
      } catch (err) {
        setError(err.message);
      }
    } else {
      // --- Handle Login ---
      try {
        const user = await Parse.User.logIn(email, password);
        onLogin(user); 
      } catch (err) {
        setError(err.message);
      }
    }
  };

  // --- NEW: Simple style objects to fix the error ---
  const tabButton = {
    padding: '1rem',
    fontSize: '1rem',
    border: 'none',
    background: 'none',
    cursor: 'pointer',
    color: '#888',
  };
  
  const activeTab = {
    ...tabButton,
    color: '#007BFF',
    borderBottom: '2px solid #007BFF',
  };


  return (
    <div className="LoginPage">
      <div className="LoginContainer">
        
        {/* --- Branding Side --- */}
        <div className="LoginBranding">
          <div className="Logo">GT</div>
          <h1>GovFund Track</h1>
          <p>Transparent Blockchain-Based Government Fund Tracking System</p>
          <div className="FeatureBox">
            <h3>Blockchain Security</h3>
            <p>Immutable records for all transactions.</p>
          </div>
          <div className="FeatureBox">
            <h3>Full Transparency</h3>
            <p>Track every dollar from allocation to completion.</p>
          </div>
        </div>

        {/* --- Form Side --- */}
        <div className="LoginFormCard">
          {/* --- CORRECTED: Login/Register Toggle --- */}
          <div style={{ display: 'flex', marginBottom: '1rem', borderBottom: '1px solid #eee' }}>
            <button onClick={() => setIsSignUp(false)} style={isSignUp ? tabButton : activeTab}>
              Login
            </button>
            <button onClick={() => setIsSignUp(true)} style={isSignUp ? activeTab : tabButton}>
              Register
            </button>
          </div>
          
          <h2>{isSignUp ? "Create Account" : "Sign In"}</h2>
          <form onSubmit={handleSubmit}>
            <div className="FormGroup">
              <label>Email Address</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Enter your email" required />
            </div>
            <div className="FormGroup">
              <label>Password</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" required />
            </div>
            <button type="submit" className="FormButton">
              {isSignUp ? "REGISTER" : "SIGN IN NOW"}
            </button>
            {/* --- CORRECTED: Error message --- */}
            {error && <p style={{ color: 'red', marginTop: '1rem' }}>{error}</p>}
          </form>
        </div>
      </div>
    </div>
  );
}
export default LoginPage;