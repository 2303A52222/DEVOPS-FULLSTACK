import mongoose, { Types } from 'mongoose'

const userSchema = new mongoose.Schema({
    name : {type : String, required :true},
    email : {type : String, required: true,unique :true},
    password : {type : String,required :true},
    role : {
        type : String,
        enum : ["customer", "owner", "admin"],
        default : "customer"
    },
    restaurantName : {type : String, default : ""},
    cartData : {type : Object,default:{}}
}, {minimize : false})

const userModel = mongoose.model.user || mongoose.model("user", userSchema);

export default userModel;