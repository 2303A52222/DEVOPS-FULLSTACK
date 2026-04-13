import React, { useEffect, useState } from 'react'
import './Profile.css'
import axios from 'axios'
import { toast } from 'react-toastify'

const Profile = ({ url, token, ownerProfile, setOwnerProfile }) => {
  const [restaurantName, setRestaurantName] = useState(ownerProfile?.restaurantName || '');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setRestaurantName(ownerProfile?.restaurantName || '');
  }, [ownerProfile]);

  const saveProfile = async (event) => {
    event.preventDefault();
    setIsSaving(true);
    try {
      const response = await axios.post(
        `${url}/api/user/owner/profile`,
        { restaurantName },
        { headers: { token } }
      );

      if (response.data.success) {
        setOwnerProfile({
          name: response.data.data.name,
          email: response.data.data.email,
          restaurantName: response.data.data.restaurantName || ''
        });
        toast.success(response.data.message || 'Restaurant profile updated');
      } else {
        toast.error(response.data.message || 'Unable to update profile');
      }
    } catch (error) {
      toast.error('Unable to update profile');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className='add'>
      <div className='profile-card'>
        <h3>Restaurant Profile</h3>
        <p className='profile-note'>Keep your restaurant details updated before adding menu items.</p>

        <div className='profile-grid'>
          <div>
            <span className='profile-label'>Owner Name</span>
            <p>{ownerProfile?.name || '-'}</p>
          </div>
          <div>
            <span className='profile-label'>Owner Email</span>
            <p>{ownerProfile?.email || '-'}</p>
          </div>
        </div>

        <form className='profile-form' onSubmit={saveProfile}>
          <label htmlFor='restaurantName'>Restaurant Name</label>
          <input
            id='restaurantName'
            type='text'
            value={restaurantName}
            onChange={(e) => setRestaurantName(e.target.value)}
            placeholder='Enter restaurant name'
            required
          />
          <button className='add-btn' type='submit' disabled={isSaving}>
            {isSaving ? 'Saving...' : 'Save Restaurant'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default Profile
