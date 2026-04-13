import React from 'react'
import './ExploreMenu.css'
import  {menu_list} from '../../assets/assets'

const ExploreMenu = ( {category, setCategory}) => {
  const toggleCategory = (menuName) => {
    setCategory((prev) => (prev === menuName ? "All" : menuName));
  };

  return (
    <div className='explore-menu' id='explore-menu'>
        <h1>Explore Our Menu</h1>
        <p className='explore-menu-text'>Choose from a diverse menu featuring  delectable array of dishes crafted with finest ingredients and culnary expertise. Our mission is to satisfy your cravings and elevate your dining experience, one delicious meal at a time </p>
        <div className="explore-menu-list">
             {menu_list.map ((item,index)=> {
                return  (
                    <button
                      type='button'
                      onClick={() => toggleCategory(item.menu_name)}
                      key={index}
                      className="explore-menu-list-item"
                    >
                        <img className= {category===item.menu_name ? "active" : ""} src= {item.menu_image} alt={item.menu_name} />
                        <p> {item.menu_name}</p>
                    </button>
                )
             })}
        </div>
        <hr />
    </div>
  )
}

export default ExploreMenu
