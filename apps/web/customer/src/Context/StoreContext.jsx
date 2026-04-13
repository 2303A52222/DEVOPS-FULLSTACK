import { createContext, useEffect, useState } from "react";
import axios from 'axios'
import { food_list as staticFoodList } from "../assets/assets";

export const StoreContext = createContext (null);

const StoreContextProvider =  (props)=> {

   const [cartItems, setCartItems] = useState({});
   const url = import.meta.env.VITE_API_URL || "http://localhost:4000";
   const [token, setToken] = useState("");
   const [food_list, setFoodList] = useState([]);
   const isMongoId = (value) => /^[a-fA-F0-9]{24}$/.test(String(value || ""));
   const isAuthMessage = (message) => /not authorised|invalid|login again|token/i.test(String(message || ""));

   const clearCustomerSession = () => {
      localStorage.removeItem("token");
      setToken("");
      setCartItems({});
   };

   const addToCart = async(itemId)=> {
     
      if ( !cartItems[itemId]) {
        setCartItems((prev)=> ({...prev,[itemId]:1}))
      } else  {
        setCartItems ((prev)=> ({...prev,[itemId]:prev[itemId]+1}))
      }
      if (token) {
         if (isMongoId(itemId)) {
            await axios.post(url+ "/api/cart/add" , {itemId}, {headers : {token}})
         }
      }
   } 
   const removeFromCart = async(itemId) => {
    setCartItems ((prev)=> ({...prev,[itemId]:prev[itemId]-1}))
    if (token) {
         if (isMongoId(itemId)) {
            await axios.post(url + "/api/cart/remove", {itemId}, {headers : {token}})
         }
    }
   }
   const getTotalCartAmount = ()=> {
      const safeCartItems = (cartItems && typeof cartItems === "object") ? cartItems : {};
      let totalAmount = 0;
      for (const item in safeCartItems) {
         if (safeCartItems[item] > 0) {
            let itemInfo = food_list.find((product)=>product._id === String(item));
            //totalAmount += itemInfo.price*cartItems[item];
            if (itemInfo) { // Ensure itemInfo exists before accessing price
               totalAmount += itemInfo.price * safeCartItems[item];
            } else {
               console.warn(`Item with id ${item} not found in food_list`);
            }
         }
      }
      return totalAmount;
   }
   // Fuction to load food items from database to frontend
   
   const fetchFoodList = async()=>  {
      try {
         const response = await axios.get(url + "/api/food/list");
         const apiFoods = response?.data?.data || [];

         if (Array.isArray(apiFoods) && apiFoods.length > 0) {
            setFoodList(apiFoods);
            return;
         }

         // Fallback: show bundled menu items when backend has no food records yet.
         setFoodList(staticFoodList.map((item) => ({
            ...item,
            _id: String(item.id),
         })));
      } catch (error) {
         // Fallback: keep UI usable even when API is temporarily unavailable.
         setFoodList(staticFoodList.map((item) => ({
            ...item,
            _id: String(item.id),
         })));
      }
   }
   

   // Function to save data on selected data on webpage even when reloaded
   
   const loadCartData = async(token)=> {
      try {
         const response = await axios.post(url+ "/api/cart/get", {}, {headers : {token}});
         if (response?.data?.success && response.data.cartData && typeof response.data.cartData === "object") {
            setCartItems(response.data.cartData);
            return;
         }

         setCartItems({});
         if (isAuthMessage(response?.data?.message)) {
            clearCustomerSession();
         }
      } catch (error) {
         setCartItems({});
      }
   }

   useEffect ( ()=> {
      
      async function loadData() {
           await fetchFoodList();
           const storedToken = localStorage.getItem("token");
           if (storedToken) {
            setToken(storedToken);
            await loadCartData(storedToken);
         } else {
            setCartItems({});
         }
      }
           loadData();
      
   },[])

    const contextValue = {
       food_list,
       cartItems,
       setCartItems,
       addToCart,
       removeFromCart,
       getTotalCartAmount,
       url,
       token,
       setToken
    } 

    return (
         <StoreContext.Provider value={contextValue}>
             {props.children}
         </StoreContext.Provider>
    )
}

export default StoreContextProvider;
