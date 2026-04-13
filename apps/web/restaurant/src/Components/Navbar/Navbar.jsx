import React from 'react'
import './Navbar.css'
import {assets} from '../../assets/assets'

const Navbar = ({ ownerProfile }) => {
  return (
    <div className='navbar'>
      <div className='brand'>
        <span className='brand-name'>HungryBites</span>
        <span className='brand-tagline'>Restaurant Panel</span>
        {ownerProfile?.restaurantName ? (
          <span className='brand-subtitle'>{ownerProfile.restaurantName}</span>
        ) : null}
      </div>
      <img className='profile' src= {assets.profile_image} alt="" />
    </div>
  )
}

export default Navbar
