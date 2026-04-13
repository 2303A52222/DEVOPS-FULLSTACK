import express from 'express'
import { addFood, addFoodByOwner, listFood, listOwnerFood, removeFood, removeOwnerFood} from '../Controllers/foodController.js'
import multer from 'multer'
import path from 'path'
import { fileURLToPath } from 'url'
import authMiddleware, { authorizeRoles } from '../Middleware/Auth.js'

const foodRouter = express.Router();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsPath = path.join(__dirname, '..', 'Uploads');

// Image Storage Engine

const storage = multer.diskStorage({
    destination : uploadsPath,
    filename : (req,file,cb)=> {
       return cb (null,`${Date.now()}${file.originalname}`)
    }
})

const upload = multer({ storage: storage });
foodRouter.post( "/add", authMiddleware, authorizeRoles("admin"), upload.single("image"), addFood)
foodRouter.get ( "/list", listFood)
foodRouter.post("/remove", authMiddleware, authorizeRoles("admin"), removeFood)
foodRouter.post("/owner/add", authMiddleware, authorizeRoles("owner"), upload.single("image"), addFoodByOwner)
foodRouter.get("/owner/list", authMiddleware, authorizeRoles("owner"), listOwnerFood)
foodRouter.post("/owner/remove", authMiddleware, authorizeRoles("owner"), removeOwnerFood)



export default foodRouter;