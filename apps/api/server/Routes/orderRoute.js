import express from 'express'
import authMiddleware from  "../Middleware/Auth.js"
import  {getOwnerSummary, listOrders, listOwnerOrders, placeOrder, updateOwnerOrderStatus, updateStatus, userOrder, verifyOrder} from  "../Controllers/orderController.js"
import { authorizeRoles } from "../Middleware/Auth.js"

const orderRouter = express.Router();

orderRouter.post( "/place", authMiddleware,placeOrder);
orderRouter.post ( "/verify", verifyOrder)
orderRouter.post ( "/userorders",authMiddleware, userOrder)
orderRouter.get ( "/list", authMiddleware, authorizeRoles("admin"), listOrders)
orderRouter.post ( "/status", authMiddleware, authorizeRoles("admin"), updateStatus)
orderRouter.get("/owner/list", authMiddleware, authorizeRoles("owner"), listOwnerOrders)
orderRouter.post("/owner/status", authMiddleware, authorizeRoles("owner"), updateOwnerOrderStatus)
orderRouter.get("/owner/summary", authMiddleware, authorizeRoles("owner"), getOwnerSummary)

export default orderRouter;