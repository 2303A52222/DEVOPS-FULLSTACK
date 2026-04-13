import express from 'express'
import { getAdminProfile, getOwnerProfile, loginUser, registerAdmin, registerOwner, registerUser, resetAdminPassword, updateAdminPassword, updateOwnerRestaurant } from '../Controllers/userController.js'
import authMiddleware, { authorizeRoles } from '../Middleware/Auth.js'

const userRouter = express.Router()

userRouter.post("/register",registerUser)
userRouter.post("/register-admin",registerAdmin)
userRouter.post("/register-owner",registerOwner)
userRouter.post("/login", loginUser)
userRouter.post("/admin/password/reset", resetAdminPassword)
userRouter.get("/owner/profile", authMiddleware, authorizeRoles("owner"), getOwnerProfile)
userRouter.post("/owner/profile", authMiddleware, authorizeRoles("owner"), updateOwnerRestaurant)
userRouter.get("/admin/profile", authMiddleware, authorizeRoles("admin"), getAdminProfile)
userRouter.post("/admin/password", authMiddleware, authorizeRoles("admin"), updateAdminPassword)

export default userRouter;