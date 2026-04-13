import React, { useContext, useState } from 'react'
import './PlaceOrder.css'
import { StoreContext } from '../../Context/StoreContext'
//import { food_list } from '../../assets/assets'
import axios from 'axios'

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const isRetryableNetworkError = (error) => {
  const status = Number(error?.response?.status || 0);
  if (!error?.response) {
    return true;
  }
  return status === 429 || status >= 500;
};

const PlaceOrder = () => {
  const { getTotalCartAmount, token, setToken, food_list, cartItems, url } = useContext(StoreContext);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [data, setData] = useState({
    firstname: "",
    lastname: "",
    email: "",
    street: "",
    city: "",
    state: "",
    zipcode: "",
    country: "",
    phone: "",
  })
  const onChangeHandler = (event) => {
    const name = event.target.name;
    const value = event.target.value;
    setData(data => ({ ...data, [name]: value }))
  }

  const isAuthMessage = (message) => /not authorised|invalid|login again|token/i.test(String(message || ""));

  const createOrderRequest = async (orderData) => {
    const maxAttempts = 6;
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        return await axios.post(`${url}/api/order/place`, orderData, { headers: { token } });
      } catch (error) {
        if (attempt === maxAttempts || !isRetryableNetworkError(error)) {
          throw error;
        }
        await wait(1200 * attempt);
      }
    }

    throw new Error("Unable to place order");
  };

  const placeOrder = async (event) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    if (!token) {
      alert("Please login before placing an order");
      return;
    }

    const orderItems = [];
    food_list.forEach((item) => {
      if (cartItems[item._id] > 0) {
        orderItems.push({ ...item, quantity: cartItems[item._id] });
      }
    });

    if (orderItems.length === 0) {
      alert("Your cart is empty");
      return;
    }

    const orderData = {
      address: data,
      items: orderItems,
      amount: getTotalCartAmount() + 2,
    };

    setIsSubmitting(true);
    try {
      const response = await createOrderRequest(orderData);
      if (response.data.success && response.data.session_url) {
        window.location.href = response.data.session_url;
      } else {
        const message = response.data.message || "Unable to start payment. Please try again.";
        if (isAuthMessage(message)) {
          localStorage.removeItem("token");
          setToken("");
        }
        alert(message);
      }
    } catch (error) {
      const status = Number(error?.response?.status || 0);
      const apiMessage = error?.response?.data?.message;
      const fallbackMessage = (!error?.response || status >= 500)
        ? "Unable to process payment right now. Please try again in a moment."
        : "Payment request failed. Check backend and try again.";
      alert(apiMessage || fallbackMessage);
    } finally {
      setIsSubmitting(false);
    }

  }
  /*const navigate = useNavigate();
  useEffect(() => {
    if (!token) {
     navigate ('/cart')
    } else if (getTotalCartAmount()===0) {
      navigate ('/cart')
    }
  }, [token]) *///Showing error because use navigate is not working

  return (
    <form onSubmit={placeOrder} className="place-order">
      <div className="place-order-left">
        <p className="title"> Delivery Information</p>
        <div className="multi-fields">
          <input required name='firstname' onChange={onChangeHandler} value={data.firstname} type="text" placeholder='First Name' />
          <input required name='lastname' onChange={onChangeHandler} value={data.lastname} type="text" placeholder='Last Name' />
        </div>
        <input required name='email' onChange={onChangeHandler} value={data.email} type="email" placeholder='Email Address' />
        <input required name='street' onChange={onChangeHandler} value={data.street} type="text" placeholder='Street' />
        <div className="multi-fields">
          <input required name='city' onChange={onChangeHandler} value={data.city} type="text" placeholder='City' />
          <input required name='state' onChange={onChangeHandler} value={data.state} type="text" placeholder='State' />
        </div>
        <div className="multi-fields">
          <input required name='zipcode' onChange={onChangeHandler} value={data.zipcode} type="text" placeholder='Zip code' />
          <input required name='country' onChange={onChangeHandler} value={data.country} type="text" placeholder='Country' />
        </div>
        <input required name='phone' onChange={onChangeHandler} value={data.phone} type="text" placeholder='Phone' />
      </div>
      <div className="place-order-right">
        <div className="cart-total">
          <h2>Cart Total</h2>
          <div>
            <div className="cart-total-details">
              <p>Subtotal</p>
              <p> ${getTotalCartAmount()}</p>
            </div>
            <hr />
            <div className="cart-total-details">
              <p>Delivery Fee</p>
              <p> ${getTotalCartAmount() === 0 ? 0 : 2}</p>
            </div>
            <hr />
            <div className="cart-total-details">
              <b>Total</b>
              <b> ${getTotalCartAmount() === 0 ? 0 : getTotalCartAmount() + 2}</b>
            </div>
          </div>
          <button type='submit' disabled={isSubmitting}>
            {isSubmitting ? 'PROCESSING...' : 'PROCEED TO PAYMENT'}
          </button>
        </div>
      </div>
    </form>
  )
}

export default PlaceOrder
