import React, { useContext } from 'react'
import './FoodDisplay.css'
import { StoreContext } from '../../Context/StoreContext'
import FoodItem from '../FoodItem/FoodItem'

const normalizeCategory = (value) => {
  const normalized = String(value || "").trim().toLowerCase();
  if (normalized === "dessert" || normalized === "desert" || normalized === "deserts") {
    return "dessert";
  }
  return normalized;
};

const FoodDisplay = ( {category}) => {

    const {food_list} = useContext(StoreContext)
  return (
    <div className='food-display' id='food-display'>
      <h2>Top dishes near you</h2>
      <div className="food-display-list">
         {food_list.map ( (item, index)=> {
          if (normalizeCategory(category) === "all" || normalizeCategory(category) === normalizeCategory(item.category)) {
            return  <FoodItem key={item._id}  _id={item._id} name={item.name} description={item.description} price={item.price} image={item.image} />
          }
          return null;
         })}
      </div>
    </div>
  )
}

export default FoodDisplay
