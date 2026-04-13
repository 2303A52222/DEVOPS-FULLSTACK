import React, { useRef, useState } from 'react'
import Navbar from './Components/Navbar/Navbar'
import Sidebar from './Components/Sidebar/Sidebar'
import  {Routes, Route, Navigate } from 'react-router-dom'
import Add from './Pages/Add/Add'
import List from './Pages/List/List'
import Order from './Pages/Orders/Orders'
import Profile from './Pages/Profile/Profile'
import Dashboard from './Pages/Dashboard/Dashboard'
import { ToastContainer} from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import axios from 'axios';
import { toast } from 'react-toastify';
import { useEffect } from 'react';
import './index.css';

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const isAuthMessage = (message) => /not authorised|not authorized|invalid|login again|token|owner not found/i.test(String(message || ""));

const isRetryableError = (error) => {
  const status = Number(error?.response?.status || 0);
  if (!error?.response) {
    return true;
  }
  return status === 429 || status >= 500;
};

const App = () => {

  const url = import.meta.env.VITE_API_URL || "http://localhost:4000";
  const [ownerToken, setOwnerToken] = useState(localStorage.getItem("ownerToken") || "");
  const [ownerProfile, setOwnerProfile] = useState({
    name: "",
    email: "",
    restaurantName: ""
  });
  const [authMode, setAuthMode] = useState("login");
  const [credentials, setCredentials] = useState({
    name: "",
    email: "",
    password: "",
    restaurantName: ""
  });
  const profileRequestVersion = useRef(0);

  const clearOwnerSession = (showMessage = false) => {
    localStorage.removeItem("ownerToken");
    setOwnerToken("");
    setOwnerProfile({ name: "", email: "", restaurantName: "" });
    if (showMessage) {
      toast.error("Session expired. Please login again");
    }
  };

  const clearSessionForToken = (activeToken, showMessage = false) => {
    const storedToken = localStorage.getItem("ownerToken") || "";
    if (!activeToken || activeToken !== storedToken) {
      return;
    }
    clearOwnerSession(showMessage);
  };

  const fetchOwnerProfile = async (activeToken) => {
    const maxAttempts = 6;
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        return await axios.get(`${url}/api/user/owner/profile`, { headers: { token: activeToken } });
      } catch (error) {
        if (attempt === maxAttempts || !isRetryableError(error)) {
          throw error;
        }
        await wait(1200 * attempt);
      }
    }

    throw new Error("Unable to load owner profile");
  };

  const authInputConfig = {
    login: [
      { key: "email", type: "email", placeholder: "Owner email" },
      { key: "password", type: "password", placeholder: "Password" }
    ],
    register: [
      { key: "name", type: "text", placeholder: "Owner name" },
      { key: "email", type: "email", placeholder: "Owner email" },
      { key: "password", type: "password", placeholder: "Create password" },
      { key: "restaurantName", type: "text", placeholder: "Restaurant name" }
    ]
  };

  const onChange = (event) => {
    setCredentials((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  };

  const loadOwnerProfile = async (token) => {
    const requestVersion = ++profileRequestVersion.current;
    try {
      const response = await fetchOwnerProfile(token);
      if (requestVersion !== profileRequestVersion.current) {
        return false;
      }

      if (response.data.success) {
        setOwnerProfile({
          name: response.data.data.name,
          email: response.data.data.email,
          restaurantName: response.data.data.restaurantName || ""
        });
        return true;
      }

      if (isAuthMessage(response?.data?.message)) {
        clearSessionForToken(token, true);
        return false;
      }

      toast.error(response.data.message || "Unable to load profile right now");
      return false;
    } catch (error) {
      if (requestVersion !== profileRequestVersion.current) {
        return false;
      }

      if (isAuthMessage(error?.response?.data?.message)) {
        clearSessionForToken(token, true);
        return false;
      }

      toast.error("Temporary connection issue. Please try again.");
      return false;
    }
  };

  const onOwnerLogin = async (event) => {
    event.preventDefault();
    try {
      const payload = authMode === "login"
        ? { email: credentials.email, password: credentials.password }
        : {
            name: credentials.name,
            email: credentials.email,
            password: credentials.password,
            restaurantName: credentials.restaurantName
          };
      const endpoint = authMode === "login" ? "/api/user/login" : "/api/user/register-owner";
      const response = await axios.post(`${url}${endpoint}`, payload);
      if (response.data.success && response.data.role === "owner") {
        localStorage.setItem("ownerToken", response.data.token);
        setOwnerToken(response.data.token);
        toast.success(authMode === "login" ? "Owner login successful" : "Owner account created");
        setCredentials({ name: "", email: "", password: "", restaurantName: "" });
        return;
      }
      toast.error(response.data.message || "Only owner accounts can access this panel");
    } catch (error) {
      const status = Number(error?.response?.status || 0);
      if (!error?.response || status >= 500) {
        toast.error("Login is temporarily unavailable. Please try again.");
        return;
      }
      toast.error(error?.response?.data?.message || (authMode === "login" ? "Login failed" : "Registration failed"));
    }
  };

  const logoutOwner = () => {
    clearOwnerSession(false);
  };

  useEffect(() => {
    if (ownerToken) {
      loadOwnerProfile(ownerToken);
    }
  }, [ownerToken]);

  if (!ownerToken) {
    return (
      <div className='auth-shell'>
        <ToastContainer/>
        <form onSubmit={onOwnerLogin} className='auth-card'>
          <h2>{authMode === "login" ? "Restaurant Owner Login" : "Create Restaurant Owner Account"}</h2>
          {authInputConfig[authMode].map((field) => (
            <input
              key={field.key}
              type={field.type}
              name={field.key}
              value={credentials[field.key]}
              onChange={onChange}
              placeholder={field.placeholder}
              required
            />
          ))}
          <button type='submit' className='add-btn auth-btn'>
            {authMode === "login" ? "Login" : "Create Account"}
          </button>
          <p className='auth-toggle'>
            {authMode === "login" ? "No owner account yet?" : "Already have an owner account?"}
            <button type='button' onClick={() => setAuthMode(authMode === "login" ? "register" : "login") }>
              {authMode === "login" ? " Register here" : " Login"}
            </button>
          </p>
        </form>
      </div>
    );
  }

  return (
    <div>
        <ToastContainer/>
       <Navbar ownerProfile={ownerProfile}/>
       <div style={{display: "flex", justifyContent: "flex-end", padding: "10px 20px"}}>
          <button className='add-btn' onClick={logoutOwner} style={{width: "120px"}}>Logout</button>
       </div>
       <hr />
       <div className="app-content">
         <Sidebar/>
          <Routes>
             <Route path = '/' element= {<Navigate to='/dashboard' replace/>}/>
             <Route path = '/dashboard' element= {<Dashboard url={url} token={ownerToken} ownerProfile={ownerProfile}/>}/>
             <Route path = '/profile' element= {<Profile url={url} token={ownerToken} ownerProfile={ownerProfile} setOwnerProfile={setOwnerProfile}/>}/>
             <Route path = '/add' element= {<Add url={url} token={ownerToken}/>}/>
             <Route path = '/list' element=  {<List url={url} token={ownerToken}/>}/>
             <Route path = '/orders' element= {<Order url={url} token={ownerToken}/>}/>
          </Routes>
       </div>
    </div>
  )
}

export default App
