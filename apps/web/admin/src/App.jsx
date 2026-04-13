import React, { useEffect, useRef, useState } from 'react'
import Navbar from './Components/Navbar/Navbar'
import Sidebar from './Components/Sidebar/Sidebar'
import  {Routes, Route, Navigate } from 'react-router-dom'
import Add from './Pages/Add/Add'
import List from './Pages/List/List'
import Order from './Pages/Orders/Orders'
import { ToastContainer} from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import axios from 'axios';
import { toast } from 'react-toastify';
import './index.css';

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const isAuthMessage = (message) => /not authorised|not authorized|invalid|login again|token|admin not found/i.test(String(message || ""));

const isRetryableError = (error) => {
  const status = Number(error?.response?.status || 0);
  if (!error?.response) {
    return true;
  }
  return status === 429 || status >= 500;
};

const App = () => {

  const url = import.meta.env.VITE_API_URL || "http://localhost:4000";
  const [adminToken, setAdminToken] = useState(localStorage.getItem("adminToken") || "");
  const [loginMode, setLoginMode] = useState("login");
  const [credentials, setCredentials] = useState({ name: "", email: "", password: "" });
  const [publicResetLoading, setPublicResetLoading] = useState(false);
  const [publicResetForm, setPublicResetForm] = useState({
    email: "",
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
  });
  const [showPasswordReset, setShowPasswordReset] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
  });
  const profileRequestVersion = useRef(0);

  const clearAdminSession = (showMessage = false) => {
    localStorage.removeItem("adminToken");
    setAdminToken("");
    setShowPasswordReset(false);
    setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    if (showMessage) {
      toast.error("Session expired. Please login again");
    }
  };

  const clearSessionForToken = (activeToken, showMessage = false) => {
    const storedToken = localStorage.getItem("adminToken") || "";
    if (!activeToken || activeToken !== storedToken) {
      return;
    }
    clearAdminSession(showMessage);
  };

  const fetchAdminProfile = async (activeToken) => {
    const maxAttempts = 6;
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        return await axios.get(`${url}/api/user/admin/profile`, { headers: { token: activeToken } });
      } catch (error) {
        if (attempt === maxAttempts || !isRetryableError(error)) {
          throw error;
        }
        await wait(1200 * attempt);
      }
    }

    throw new Error("Unable to load admin profile");
  };

  const loadAdminProfile = async (activeToken) => {
    const requestVersion = ++profileRequestVersion.current;
    try {
      const response = await fetchAdminProfile(activeToken);
      if (requestVersion !== profileRequestVersion.current) {
        return false;
      }

      if (!response.data.success) {
        if (isAuthMessage(response?.data?.message)) {
          clearSessionForToken(activeToken, true);
          return false;
        }
        toast.error(response.data.message || "Unable to validate admin session right now");
        return;
      }
      return true;
    } catch (error) {
      if (requestVersion !== profileRequestVersion.current) {
        return false;
      }

      const apiMessage = error?.response?.data?.message;
      if (isAuthMessage(apiMessage)) {
        clearSessionForToken(activeToken, true);
        return false;
      }

      toast.error("Temporary connection issue. Please try again.");
      return false;
    }
  };

  const onChange = (event) => {
    setCredentials((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  };

  const onAdminLogin = async (event) => {
    event.preventDefault();
    try {
      const response = await axios.post(`${url}/api/user/login`, credentials);
      if (response.data.success && response.data.role === "admin") {
        localStorage.setItem("adminToken", response.data.token);
        setAdminToken(response.data.token);
        setLoginMode("login");
        toast.success("Admin login successful");
        return;
      }
      toast.error(response.data.message || "Only admin accounts can access this panel");
    } catch (error) {
      const status = Number(error?.response?.status || 0);
      if (!error?.response || status >= 500) {
        toast.error("Login is temporarily unavailable. Please try again.");
        return;
      }
      toast.error(error?.response?.data?.message || "Login failed");
    }
  };

  const onAdminSignup = async (event) => {
    event.preventDefault();
    try {
      const response = await axios.post(`${url}/api/user/register-admin`, {
        name: credentials.name,
        email: credentials.email,
        password: credentials.password,
      });

      if (response.data.success && response.data.role === "admin") {
        localStorage.setItem("adminToken", response.data.token);
        setAdminToken(response.data.token);
        setLoginMode("login");
        toast.success(response.data.message || "Admin signup successful");
        return;
      }

      toast.error(response.data.message || "Unable to create admin account");
    } catch (error) {
      toast.error(error?.response?.data?.message || "Signup failed");
    }
  };

  const onPublicResetChange = (event) => {
    setPublicResetForm((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  };

  const onPublicResetPassword = async (event) => {
    event.preventDefault();

    if (publicResetForm.newPassword.length < 8) {
      toast.error("New password must be at least 8 characters");
      return;
    }

    if (publicResetForm.newPassword !== publicResetForm.confirmPassword) {
      toast.error("New password and confirm password do not match");
      return;
    }

    setPublicResetLoading(true);
    try {
      const response = await axios.post(`${url}/api/user/admin/password/reset`, {
        email: publicResetForm.email,
        currentPassword: publicResetForm.currentPassword,
        newPassword: publicResetForm.newPassword,
      });

      if (!response.data.success) {
        toast.error(response.data.message || "Unable to reset password");
        return;
      }

      toast.success(response.data.message || "Password reset successful");
      setCredentials({ name: "", email: publicResetForm.email, password: "" });
      setPublicResetForm({ email: "", currentPassword: "", newPassword: "", confirmPassword: "" });
      setLoginMode("login");
    } catch (error) {
      const message = error?.response?.data?.message;
      toast.error(message || "Unable to reset password right now");
    } finally {
      setPublicResetLoading(false);
    }
  };

  const onPasswordFormChange = (event) => {
    setPasswordForm((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  };

  const onResetPassword = async (event) => {
    event.preventDefault();
    if (!adminToken) {
      toast.error("Please login again");
      return;
    }
    if (passwordForm.newPassword.length < 8) {
      toast.error("New password must be at least 8 characters");
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error("New password and confirm password do not match");
      return;
    }

    setUpdatingPassword(true);
    try {
      const response = await axios.post(
        `${url}/api/user/admin/password`,
        {
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword
        },
        { headers: { token: adminToken } }
      );

      if (response.data.success) {
        toast.success(response.data.message || "Password updated");
        setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
        setShowPasswordReset(false);
        return;
      }

      if (isAuthMessage(response?.data?.message)) {
        clearSessionForToken(adminToken, true);
        return;
      }

      toast.error(response.data.message || "Unable to update password");
    } catch (error) {
      const apiMessage = error?.response?.data?.message;
      if (isAuthMessage(apiMessage)) {
        clearSessionForToken(adminToken, true);
        return;
      }

      toast.error(apiMessage || "Unable to update password right now");
    } finally {
      setUpdatingPassword(false);
    }
  };

  const logoutAdmin = () => {
    clearAdminSession(false);
  };

  useEffect(() => {
    if (adminToken) {
      loadAdminProfile(adminToken);
    }
  }, [adminToken]);

  if (!adminToken) {
    return (
      <div className='add'>
        <ToastContainer/>
        <form
          onSubmit={loginMode === "login" ? onAdminLogin : (loginMode === "signup" ? onAdminSignup : onPublicResetPassword)}
          className='flex-col'
          style={{maxWidth: "420px", marginTop: "60px"}}
        >
          <h2>{loginMode === "login" ? "Admin Login" : (loginMode === "signup" ? "Admin Sign Up" : "Reset Admin Password")}</h2>
          {loginMode === "login" ? (
            <>
              <input
                type='email'
                name='email'
                value={credentials.email}
                onChange={onChange}
                placeholder='Admin email'
                required
              />
              <input
                type='password'
                name='password'
                value={credentials.password}
                onChange={onChange}
                placeholder='Password'
                required
              />
              <button type='submit' className='add-btn'>Login</button>
              <button
                type='button'
                className='add-btn'
                style={{background: '#0f766e'}}
                onClick={() => setLoginMode("signup")}
              >
                Sign Up
              </button>
              <button
                type='button'
                className='add-btn'
                style={{background: '#111827'}}
                onClick={() => setLoginMode("reset")}
              >
                Reset Password
              </button>
              <p style={{fontSize: "13px", color: "#666"}}>
                Use an admin account created in database
              </p>
            </>
          ) : loginMode === "signup" ? (
            <>
              <input
                type='text'
                name='name'
                value={credentials.name}
                onChange={onChange}
                placeholder='Admin name'
                required
              />
              <input
                type='email'
                name='email'
                value={credentials.email}
                onChange={onChange}
                placeholder='Admin email'
                required
              />
              <input
                type='password'
                name='password'
                value={credentials.password}
                onChange={onChange}
                placeholder='Password (min 8 chars)'
                minLength={8}
                required
              />
              <button type='submit' className='add-btn'>Create Admin Account</button>
              <button
                type='button'
                className='add-btn'
                style={{background: '#111827'}}
                onClick={() => setLoginMode("login")}
              >
                Back to Login
              </button>
            </>
          ) : (
            <>
              <input
                type='email'
                name='email'
                value={publicResetForm.email}
                onChange={onPublicResetChange}
                placeholder='Admin email'
                required
              />
              <input
                type='password'
                name='currentPassword'
                value={publicResetForm.currentPassword}
                onChange={onPublicResetChange}
                placeholder='Current password'
                required
              />
              <input
                type='password'
                name='newPassword'
                value={publicResetForm.newPassword}
                onChange={onPublicResetChange}
                placeholder='New password (min 8 chars)'
                minLength={8}
                required
              />
              <input
                type='password'
                name='confirmPassword'
                value={publicResetForm.confirmPassword}
                onChange={onPublicResetChange}
                placeholder='Confirm new password'
                required
              />
              <button type='submit' className='add-btn' disabled={publicResetLoading}>
                {publicResetLoading ? 'RESETTING...' : 'RESET PASSWORD'}
              </button>
              <button
                type='button'
                className='add-btn'
                style={{background: '#111827'}}
                onClick={() => setLoginMode("login")}
              >
                Back to Login
              </button>
            </>
          )}
        </form>
      </div>
    );
  }

  return (
    <div>
        <ToastContainer/>
       <Navbar/>
       <div style={{display: "flex", justifyContent: "flex-end", gap: "10px", padding: "10px 20px", flexWrap: "wrap"}}>
         <button
           className='add-btn'
           onClick={() => setShowPasswordReset((prev) => !prev)}
           style={{width: "170px"}}
         >
           {showPasswordReset ? "Close Reset" : "Reset Password"}
         </button>
         <button className='add-btn' onClick={logoutAdmin} style={{width: "120px"}}>Logout</button>
       </div>
       {showPasswordReset && (
         <form
           onSubmit={onResetPassword}
           className='flex-col'
           style={{maxWidth: "420px", margin: "0 20px 14px auto"}}
         >
           <h3 style={{margin: "0 0 8px 0"}}>Reset Admin Password</h3>
           <input
             type='password'
             name='currentPassword'
             value={passwordForm.currentPassword}
             onChange={onPasswordFormChange}
             placeholder='Current password'
             required
           />
           <input
             type='password'
             name='newPassword'
             value={passwordForm.newPassword}
             onChange={onPasswordFormChange}
             placeholder='New password (min 8 chars)'
             minLength={8}
             required
           />
           <input
             type='password'
             name='confirmPassword'
             value={passwordForm.confirmPassword}
             onChange={onPasswordFormChange}
             placeholder='Confirm new password'
             required
           />
           <button type='submit' className='add-btn' disabled={updatingPassword}>
             {updatingPassword ? 'UPDATING...' : 'UPDATE PASSWORD'}
           </button>
         </form>
       )}
       <hr />
       <div className="app-content">
         <Sidebar/>
          <Routes>
             <Route path = '/' element= {<Navigate to='/orders' replace/>}/>
           <Route path = '/add' element= {<Add url={url} token={adminToken}/>}/>
           <Route path = '/list' element=  {<List url={url} token={adminToken}/>}/>
           <Route path = '/orders' element= {<Order url={url} token={adminToken}/>}/>
          </Routes>
       </div>
    </div>
  )
}

export default App
