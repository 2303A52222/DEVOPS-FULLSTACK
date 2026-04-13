import React from 'react'
import './Navbar.css'
import {assets} from '../../assets/assets'

const Navbar = () => {
  return (
    <div className='navbar'>
      <div className='brand'>
        <span className='brand-name'>HungryBites</span>
        <span className='brand-tagline'>Admin Panel</span>
      </div>
      <img className='profile' src= {assets.profile_image} alt="" />
    </div>
  )
}

export default Navbar
