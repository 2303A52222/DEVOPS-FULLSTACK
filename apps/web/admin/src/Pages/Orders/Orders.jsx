import React from 'react'
import './Orders.css'
import { useState } from 'react'
import  {toast} from 'react-toastify'
import { useEffect } from 'react'
import  axios from 'axios'
import { assets } from '../../assets/assets'

const Orders = ({url, token}) => {

  const [orders, setOrders] = useState([]);
  const getRestaurantNames = (items = []) => {
    const names = [...new Set(items
      .map((item) => (item.ownerRestaurantName || "").trim())
      .filter(Boolean))];
    if (names.length > 0) {
      return names;
    }
    return ["Unassigned Restaurant"];
  };

  const fetchAllOrders = async() => {
    const response = await axios.get(url + "/api/order/list", {headers : {token}});
    if (response.data.success) {
      setOrders(response.data.data)
    } else {
         toast.error( "Error")
    }

  }
  const statusHandler = async(event,orderId)=>{
    const response = await axios.post(url +  "/api/order/status",  {
      orderId,
      status : event.target.value,
    }, {headers : {token}})
    if (response.data.success) {
      await fetchAllOrders();
    }
  }
  useEffect ( ()=> {
    fetchAllOrders();
  },[])
  return (
    <div className='order add'>
      <h3>Order Tracking (Admin)</h3>
      <div className="order-list">
         {orders.map((order, index)=> (
          <div key={index} className="order-item">
              <img src= {assets.parcel_icon} alt="" />
              <div>
                <p className='order-item-name'>
                   {order.items.map((item, index)=> {
                    if (index === order.items.length - 1) {
                      return item.name +  " x " + item.quantity
                    } else {
                      return item.name +  " x " + item.quantity +  ", "
                    }
                   })}
                </p>
                <div className='restaurant-badges'>
                  {getRestaurantNames(order.items).map((restaurantName) => (
                    <span key={restaurantName} className='restaurant-badge'>{restaurantName}</span>
                  ))}
                </div>
                <p className='order-item-name'>{(order.address?.firstname || "") + " " + (order.address?.lastname || "")}</p>
                <div className="order-item-address">
                  <p>{(order.address?.street || "") + ", "}</p>
                  <p>{(order.address?.city || "") + ", " + (order.address?.state || "") + ", " + (order.address?.country || "") + ", " + (order.address?.zipcode || "")}</p>
                </div>
                <p className='order-item-phone'>{order.address?.phone || ""}</p>
              </div>
              <p>Items :{order.items.length}</p>
              <p>${order.amount}</p>
              <select onChange={(event)=>statusHandler(event,order._id)} value={order.status}>
                <option value="Food Processing">Food Processing</option>
                <option value="Preparing">Preparing</option>
                <option value="Out for Delivery">Out for Delivery</option>
                <option value="Delivered">Delivered</option>
                <option value="Cancelled">Cancelled</option>
              </select>
          </div>
         ))}
      </div>
    </div>
  )
}

export default Orders
