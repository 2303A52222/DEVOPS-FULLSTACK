import express from  "express"
import cors from "cors"
import { connectDB, isMongoConnected } from "./Config/db.js"
import foodRouter from "./Routes/foodRoute.js"
import userRouter from "./Routes/userRoute.js"
import 'dotenv/config.js'
import cartRouter from "./Routes/cartRoute.js"
import orderRouter from "./Routes/orderRoute.js"
import path from "path"
import { fileURLToPath } from "url"

//App Config
const app = express()
const port = process.env.PORT || 4000;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsPath = path.join(__dirname, "Uploads");

//middleware
app.use(express.json())

// CORS Configuration
const corsOrigins = process.env.CORS_ORIGIN 
  ? process.env.CORS_ORIGIN.split(',').map(origin => origin.trim())
  : ['http://localhost:3000', 'http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175'];

app.use(cors({
  origin: corsOrigins,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'token', 'Token']
}))

// Keep a warm-up attempt on startup.
connectDB().catch(() => {});

// Ensure API routes run only after database is ready in serverless cold starts.
app.use("/api", async (req, res, next) => {
    try {
        await connectDB();
        next();
    } catch (error) {
        return res.status(503).json({
            success: false,
            message: "Database is starting. Please retry in a few seconds"
        });
    }
});

//API endpoint
app.use ("/api/food",foodRouter)
app.use ("/images", express.static(uploadsPath))
app.use ( "/api/user", userRouter)
app.use ( "/api/cart",cartRouter)
app.use ( "/api/order" , orderRouter)

// Explicit JSON 404 for unknown API routes.
app.use("/api", (req, res) => {
    res.status(404).json({ success: false, message: "API route not found" });
});

// Health check endpoint
app.get("/health", (req, res) => {
    res.status(200).json({ 
        status: "healthy", 
        message: "Backend API is running",
        database: isMongoConnected() ? "✅ Connected" : "⚠️  Connecting...",
        timestamp: new Date().toISOString()
    });
});

// Root endpoint
app.get("/", (req,res)=> {
    res.json({ 
        status: "success", 
        message: "HungryBites Backend API is running",
        version: "1.0.0",
        database: isMongoConnected() ? "✅ Connected" : "⚠️  Connecting...",
        endpoints: {
            health: "/health",
            api: "/api",
            food: "/api/food/list",
            user: "/api/user/login"
        }
    })
});

// Start server
const server = app.listen(port, () => {
    console.log(`✅ Server Started on port ${port}`);
    console.log(`📍 API URL: http://localhost:${port}`);
    console.log(`🏥 Health Check: http://localhost:${port}/health`);
});

// Handle server errors
server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
        console.error(`❌ Port ${port} is already in use`);
    } else {
        console.error('❌ Server Error:', error);
    }
    process.exit(1);
});