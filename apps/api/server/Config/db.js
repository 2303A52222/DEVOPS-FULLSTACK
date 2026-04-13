import mongoose from "mongoose";

let isConnected = false;
let connectPromise = null;

export const connectDB = async()=> {
    if (isConnected && mongoose.connection.readyState === 1) {
        return mongoose.connection;
    }

    if (connectPromise) {
        return connectPromise;
    }

    const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/food-del';
    connectPromise = mongoose.connect(mongoUri, {
            useNewUrlParser: true,
            useUnifiedTopology: true,
            serverSelectionTimeoutMS: 15000,
        })
        .then(() => {
            isConnected = true;
            console.log("✅ MongoDB Connected Successfully");
            return mongoose.connection;
        })
        .catch((error) => {
            isConnected = false;
            console.error("❌ MongoDB Connection Error:", error.message);
            throw error;
        })
        .finally(() => {
            connectPromise = null;
        });

    return connectPromise;
}

export const isMongoConnected = () => isConnected && mongoose.connection.readyState === 1;