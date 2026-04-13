import "dotenv/config";
import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import foodModel from "../Models/FoodModel.js";

const mongoUri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/food-del";

const seedFoods = [
  { name: "Greek salad", imageKey: 1, price: 12, description: "Food provides essential nutrients for overall health and well-being", category: "Salad" },
  { name: "Veg salad", imageKey: 2, price: 18, description: "Food provides essential nutrients for overall health and well-being", category: "Salad" },
  { name: "Clover Salad", imageKey: 3, price: 16, description: "Food provides essential nutrients for overall health and well-being", category: "Salad" },
  { name: "Chicken Salad", imageKey: 4, price: 24, description: "Food provides essential nutrients for overall health and well-being", category: "Salad" },
  { name: "Lasagna Rolls", imageKey: 5, price: 14, description: "Food provides essential nutrients for overall health and well-being", category: "Rolls" },
  { name: "Peri Peri Rolls", imageKey: 6, price: 12, description: "Food provides essential nutrients for overall health and well-being", category: "Rolls" },
  { name: "Chicken Rolls", imageKey: 7, price: 20, description: "Food provides essential nutrients for overall health and well-being", category: "Rolls" },
  { name: "Veg Rolls", imageKey: 8, price: 15, description: "Food provides essential nutrients for overall health and well-being", category: "Rolls" },
  { name: "Ripple Ice Cream", imageKey: 9, price: 14, description: "Food provides essential nutrients for overall health and well-being", category: "Deserts" },
  { name: "Fruit Ice Cream", imageKey: 10, price: 22, description: "Food provides essential nutrients for overall health and well-being", category: "Deserts" },
  { name: "Jar Ice Cream", imageKey: 11, price: 10, description: "Food provides essential nutrients for overall health and well-being", category: "Deserts" },
  { name: "Vanilla Ice Cream", imageKey: 12, price: 12, description: "Food provides essential nutrients for overall health and well-being", category: "Deserts" },
  { name: "Chicken Sandwich", imageKey: 13, price: 12, description: "Food provides essential nutrients for overall health and well-being", category: "Sandwich" },
  { name: "Vegan Sandwich", imageKey: 14, price: 18, description: "Food provides essential nutrients for overall health and well-being", category: "Sandwich" },
  { name: "Grilled Sandwich", imageKey: 15, price: 16, description: "Food provides essential nutrients for overall health and well-being", category: "Sandwich" },
  { name: "Bread Sandwich", imageKey: 16, price: 24, description: "Food provides essential nutrients for overall health and well-being", category: "Sandwich" },
  { name: "Cup Cake", imageKey: 17, price: 14, description: "Food provides essential nutrients for overall health and well-being", category: "Cake" },
  { name: "Vegan Cake", imageKey: 18, price: 12, description: "Food provides essential nutrients for overall health and well-being", category: "Cake" },
  { name: "Butterscotch Cake", imageKey: 19, price: 20, description: "Food provides essential nutrients for overall health and well-being", category: "Cake" },
  { name: "Sliced Cake", imageKey: 20, price: 15, description: "Food provides essential nutrients for overall health and well-being", category: "Cake" },
  { name: "Garlic Mushroom", imageKey: 21, price: 14, description: "Food provides essential nutrients for overall health and well-being", category: "Pure Veg" },
  { name: "Fried Cauliflower", imageKey: 22, price: 22, description: "Food provides essential nutrients for overall health and well-being", category: "Pure Veg" },
  { name: "Mix Veg Pulao", imageKey: 23, price: 10, description: "Food provides essential nutrients for overall health and well-being", category: "Pure Veg" },
  { name: "Rice Zucchini", imageKey: 24, price: 12, description: "Food provides essential nutrients for overall health and well-being", category: "Pure Veg" },
  { name: "Cheese Pasta", imageKey: 25, price: 12, description: "Food provides essential nutrients for overall health and well-being", category: "Pasta" },
  { name: "Tomato Pasta", imageKey: 26, price: 18, description: "Food provides essential nutrients for overall health and well-being", category: "Pasta" },
  { name: "Creamy Pasta", imageKey: 27, price: 16, description: "Food provides essential nutrients for overall health and well-being", category: "Pasta" },
  { name: "Chicken Pasta", imageKey: 28, price: 24, description: "Food provides essential nutrients for overall health and well-being", category: "Pasta" },
  { name: "Buttter Noodles", imageKey: 29, price: 14, description: "Food provides essential nutrients for overall health and well-being", category: "Noodles" },
  { name: "Veg Noodles", imageKey: 30, price: 12, description: "Food provides essential nutrients for overall health and well-being", category: "Noodles" },
  { name: "Somen Noodles", imageKey: 31, price: 20, description: "Food provides essential nutrients for overall health and well-being", category: "Noodles" },
  { name: "Cooked Noodles", imageKey: 32, price: 15, description: "Food provides essential nutrients for overall health and well-being", category: "Noodles" }
];

function resolveImageFilename(imageKey) {
  const uploadsDir = path.resolve(process.cwd(), "Uploads");
  if (!fs.existsSync(uploadsDir)) {
    return `food_${imageKey}.png`;
  }

  const files = fs.readdirSync(uploadsDir);
  const targetSuffix = `food_${imageKey}.png`;
  const match = files.find((fileName) => fileName.endsWith(targetSuffix));
  return match || targetSuffix;
}

async function seed() {
  await mongoose.connect(mongoUri);

  const docs = seedFoods.map((item) => ({
    name: item.name,
    description: item.description,
    price: item.price,
    category: item.category,
    image: resolveImageFilename(item.imageKey)
  }));

  await foodModel.deleteMany({});
  await foodModel.insertMany(docs);

  console.log(`Seed complete: inserted ${docs.length} food items.`);
  await mongoose.disconnect();
}

seed().catch(async (error) => {
  console.error("Seed failed:", error);
  try {
    await mongoose.disconnect();
  } catch {
    // no-op
  }
  process.exit(1);
});
