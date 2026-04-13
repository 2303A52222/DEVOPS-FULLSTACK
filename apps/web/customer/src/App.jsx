import React, { useState } from 'react'
import Navbar from './Components/Navbar/Navbar'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Home from './Pages/Home/Home'
import Cart from './Pages/Cart/Cart'
import PlaceOrder from './Pages/PlaceOrder/PlaceOrder'
import Footer from './Components/Footer/Footer'
import LoginPopup from './Components/LogInPopUp/LoginPopup'
import Verify from './Pages/Verify/Verify'
import MyOrder from './Pages/MyOrders/MyOrder'
import Landing from './Pages/Landing/Landing'

const App = () => {
  const [showLogin, setShowLogin] = useState(false);
  const location = useLocation();

  if (location.pathname === '/') {
    return <Landing />;
  }

  return (
     <>
      {showLogin  ? <LoginPopup setShowLogin={setShowLogin} /> : <> </>}
    <div className='app'>
       <Navbar  setShowLogin= {setShowLogin}/>
        <Routes>
           <Route path='/home' element={<Home/>}/>
           <Route path='/cart' element={<Cart/>}/>
           <Route path='/order' element={<PlaceOrder/>}/>
            <Route path='/verify' element= { <Verify/>}/>
             <Route path='/myorders' element= { <MyOrder/>}/>
             <Route path='*' element={<Navigate to='/home' replace/>}/>
        </Routes>
    </div>
    <Footer/>
    </>
  )
}

export default App
