import userModel from "../Models/userModel.js";
import jwt from  "jsonwebtoken"
import bcrypt from  "bcrypt"
import validator from  "validator"
import foodModel from "../Models/FoodModel.js";

const allowedSelfSignupRoles = ["customer", "owner"];
const normalizeEmail = (value) => String(value || "").trim().toLowerCase();

// Login user
const loginUser = async(req,res)=> {
    const email = normalizeEmail(req.body.email);
    const password = String(req.body.password || "");

    if (!email || !password) {
        return res.json({success : false, message : "Email and password are required"});
    }

    try {
        const user = await userModel.findOne({email});
        if (!user) {
            return res.json({success :false,message : "User doesn't exist"})
        }
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.json({success :false,message : "Invalid credentials"})
        }
        const token = createToken(user);
        res.json({
            success:true,
            token,
            role: user.role,
            name: user.name,
            restaurantName: user.restaurantName || ""
        })
    } catch (error) {
        console.log(error);
        res.json({success : false, message : "Error"})
        
    }
}
//To create token
const createToken =  (user)=> {
    return jwt.sign({id: user._id, role: user.role}, process.env.JWT_SECRET)
}

//register user
const registerUser = async(req,res)=> {
    const name = String(req.body.name || "").trim();
    const password = String(req.body.password || "");
    const email = normalizeEmail(req.body.email);
    const requestedRole = (req.body.role || "customer").toLowerCase();
    const role = allowedSelfSignupRoles.includes(requestedRole) ? requestedRole : "customer";
    const restaurantName = (req.body.restaurantName || "").trim();
    try {
        if (!name) {
            return res.json({success : false, message : "Name is required"});
        }

        // Validating email format and strong password
        if (!validator.isEmail (email)) {
            return res.json ({success :false, message : "Please enter valid email"})
        }
        if (password.length <  8) {
            return res.json ({success : false, message : "Please enter a strong password"})
        }

        // Checking if user already exits
        const exists = await userModel.findOne({email});
        if (exists) {
            const isMatch = await bcrypt.compare(password, exists.password);
            if (!isMatch) {
                return res.json({success :false, message : "User already exists. Please login with your existing password"});
            }

            if (role === "owner" && exists.role !== "owner") {
                return res.json({success : false, message : "This email already belongs to a customer account. Use a different email for owner account"});
            }

            const token = createToken(exists);
            return res.json({
                success : true,
                token,
                role: exists.role,
                name: exists.name,
                restaurantName: exists.restaurantName || "",
                message: "Account already exists. Logged in successfully"
            });
        }

        if (role === "owner" && !restaurantName) {
            return res.json({success : false, message : "Restaurant name is required for owner accounts"});
        }
        // Hashing user password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password,salt);

        const newUser = new userModel({
            name : name,
            email :email,
            password :hashedPassword,
            role,
            restaurantName : role === "owner" ? restaurantName : ""
        })

        const user = await newUser.save()
        const token = createToken(user)
        res.json ({
            success : true,
            token,
            role: user.role,
            name: user.name,
            restaurantName: user.restaurantName || ""
        });

    } catch (error) {
        console.log(error);
        res.json({success : false, message : "Error"})
        
    }

}

const registerOwner = async (req, res) => {
    req.body.role = "owner";
    return registerUser(req, res);
}

const registerAdmin = async (req, res) => {
    const name = String(req.body.name || "").trim();
    const email = normalizeEmail(req.body.email);
    const password = String(req.body.password || "");

    try {
        if (!name) {
            return res.json({ success: false, message: "Name is required" });
        }

        if (!validator.isEmail(email)) {
            return res.json({ success: false, message: "Please enter valid email" });
        }

        if (password.length < 8) {
            return res.json({ success: false, message: "Please enter a strong password" });
        }

        const exists = await userModel.findOne({ email });
        if (exists) {
            if (exists.role !== "admin") {
                return res.json({ success: false, message: "This email belongs to a non-admin account" });
            }

            const isMatch = await bcrypt.compare(password, exists.password);
            if (!isMatch) {
                return res.json({ success: false, message: "Admin already exists. Please login with existing password" });
            }

            const token = createToken(exists);
            return res.json({
                success: true,
                token,
                role: exists.role,
                name: exists.name,
                message: "Admin account already exists. Logged in successfully"
            });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const newAdmin = new userModel({
            name,
            email,
            password: hashedPassword,
            role: "admin",
            restaurantName: ""
        });

        const admin = await newAdmin.save();
        const token = createToken(admin);

        return res.json({
            success: true,
            token,
            role: admin.role,
            name: admin.name,
            message: "Admin account created successfully"
        });
    } catch (error) {
        console.log(error);
        return res.json({ success: false, message: "Error" });
    }
}

const getOwnerProfile = async (req, res) => {
    try {
        const owner = await userModel.findById(req.userId).select("name email role restaurantName");
        if (!owner || owner.role !== "owner") {
            return res.json({ success: false, message: "Owner not found" });
        }
        res.json({ success: true, data: owner });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Error" });
    }
};

const getAdminProfile = async (req, res) => {
    try {
        const admin = await userModel.findById(req.userId).select("name email role");
        if (!admin || admin.role !== "admin") {
            return res.json({ success: false, message: "Admin not found" });
        }
        res.json({ success: true, data: admin });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Error" });
    }
};

const updateAdminPassword = async (req, res) => {
    const currentPassword = String(req.body.currentPassword || "");
    const newPassword = String(req.body.newPassword || "");

    if (!currentPassword || !newPassword) {
        return res.json({ success: false, message: "Current password and new password are required" });
    }

    if (newPassword.length < 8) {
        return res.json({ success: false, message: "New password must be at least 8 characters" });
    }

    if (currentPassword === newPassword) {
        return res.json({ success: false, message: "New password must be different from current password" });
    }

    try {
        const admin = await userModel.findById(req.userId);
        if (!admin || admin.role !== "admin") {
            return res.json({ success: false, message: "Admin not found" });
        }

        const isMatch = await bcrypt.compare(currentPassword, admin.password);
        if (!isMatch) {
            return res.json({ success: false, message: "Current password is incorrect" });
        }

        const salt = await bcrypt.genSalt(10);
        admin.password = await bcrypt.hash(newPassword, salt);
        await admin.save();

        res.json({ success: true, message: "Password updated successfully" });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Error" });
    }
}

const resetAdminPassword = async (req, res) => {
    const email = normalizeEmail(req.body.email);
    const currentPassword = String(req.body.currentPassword || "");
    const newPassword = String(req.body.newPassword || "");

    if (!email || !currentPassword || !newPassword) {
        return res.json({ success: false, message: "Email, current password and new password are required" });
    }

    if (!validator.isEmail(email)) {
        return res.json({ success: false, message: "Please enter valid email" });
    }

    if (newPassword.length < 8) {
        return res.json({ success: false, message: "New password must be at least 8 characters" });
    }

    if (currentPassword === newPassword) {
        return res.json({ success: false, message: "New password must be different from current password" });
    }

    try {
        const admin = await userModel.findOne({ email, role: "admin" });
        if (!admin) {
            return res.json({ success: false, message: "Admin account not found for this email" });
        }

        const isMatch = await bcrypt.compare(currentPassword, admin.password);
        if (!isMatch) {
            return res.json({ success: false, message: "Current password is incorrect" });
        }

        const salt = await bcrypt.genSalt(10);
        admin.password = await bcrypt.hash(newPassword, salt);
        await admin.save();

        res.json({ success: true, message: "Password reset successful. Please login with new password" });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Error" });
    }
}

const updateOwnerRestaurant = async (req, res) => {
    const restaurantName = (req.body.restaurantName || "").trim();
    if (!restaurantName) {
        return res.json({ success: false, message: "Restaurant name is required" });
    }

    try {
        const owner = await userModel.findById(req.userId);
        if (!owner || owner.role !== "owner") {
            return res.json({ success: false, message: "Owner not found" });
        }

        owner.restaurantName = restaurantName;
        await owner.save();

        await foodModel.updateMany(
            { ownerId: owner._id },
            { $set: { ownerRestaurantName: restaurantName } }
        );

        res.json({
            success: true,
            message: "Restaurant profile updated",
            data: {
                name: owner.name,
                email: owner.email,
                role: owner.role,
                restaurantName: owner.restaurantName
            }
        });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Error" });
    }
}

export {loginUser,registerUser,registerOwner,registerAdmin,getOwnerProfile,updateOwnerRestaurant,getAdminProfile,updateAdminPassword,resetAdminPassword}