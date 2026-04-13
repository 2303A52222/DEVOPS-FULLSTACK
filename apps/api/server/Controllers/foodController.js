import foodModel from "../Models/FoodModel.js";
import fs from 'fs'
import foodRouter from "../Routes/foodRoute.js";
import path from "path";
import { fileURLToPath } from "url";
import userModel from "../Models/userModel.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsPath = path.join(__dirname, "..", "Uploads");

//add food item

const addFood =  async(req,res)=> {
    
    let image_filename = `${req.file.filename}`; //Commented before of cannot read filename error, without this it's working fine
    const food = new foodModel ({
        name : req.body.name,
        description : req.body.description,
        price : req.body.price,
        category : req.body.category,
        image : image_filename
    })
    try {
        await food.save();
        res.json({success :true, message : "Food Added"})
    } catch (error) {
        console.log(error);
        res.json({success :false, message : "Error"})
        
    }
}

const addFoodByOwner = async (req, res) => {
    if (!req.file) {
        return res.json({ success: false, message: "Food image is required" });
    }

    try {
        const owner = await userModel.findById(req.userId);
        if (!owner || owner.role !== "owner") {
            return res.json({ success: false, message: "Only restaurant owners can add foods" });
        }
        if (!owner.restaurantName) {
            return res.json({ success: false, message: "Set your restaurant profile before adding foods" });
        }

        const food = new foodModel({
            ownerId : req.userId,
            ownerRestaurantName : owner.restaurantName || "",
            name : req.body.name,
            description : req.body.description,
            price : req.body.price,
            category : req.body.category,
            image : req.file.filename
        });

        await food.save();
        res.json({success :true, message : "Food Added"});
    } catch (error) {
        console.log(error);
        res.json({success :false, message : "Error"});
    }
}

// all food list
const listFood = async(req,res) => {
    try {
        const foods = await foodModel.find({});
        res.json ({success :true,data :foods})
    } catch (error) {
        console.log(error);
        res.json ({success :false,message : "Error"});
        
    }
}
// remove food item

const removeFood = async (req,res)=> {
    try {
        const food = await foodModel.findById(req.body.id);
        fs.unlink(path.join(uploadsPath, food.image), ()=> {})
        await foodModel.findByIdAndDelete(req.body.id);
        res.json({success : true, message : "Food Removed"})
    } catch (error) {
        console.log (error);
        res.json({success :false, message : "Error"});
    }

}

const listOwnerFood = async (req, res) => {
    try {
        const foods = await foodModel.find({ ownerId: req.userId });
        res.json({ success: true, data: foods });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Error" });
    }
}

const removeOwnerFood = async (req, res) => {
    try {
        const food = await foodModel.findOne({ _id: req.body.id, ownerId: req.userId });
        if (!food) {
            return res.json({ success: false, message: "Food not found for this owner" });
        }

        if (food.image) {
            fs.unlink(path.join(uploadsPath, food.image), ()=> {})
        }

        await foodModel.findByIdAndDelete(req.body.id);
        res.json({ success: true, message: "Food Removed" });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Error" });
    }
}


export {addFood,addFoodByOwner,listFood,listOwnerFood,removeFood,removeOwnerFood}