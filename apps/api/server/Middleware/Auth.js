import jwt from 'jsonwebtoken'

const authMiddleware = async (req, res, next)=> {
    const {token} = req.headers;
    if( !token) {
        return res.json ( {success : false, message :  "Not authorised, Login Again"})
    }
    try {
       const token_decode = jwt.verify(token,process.env.JWT_SECRET);
       req.userId = token_decode.id;
       req.userRole = token_decode.role || "customer";
       req.body.userId = token_decode.id;
       next(); 
    } catch (error) {
        return res.json ({success : false,message : "Invalid or expired token. Login again"})
    }
}

const authorizeRoles = (...roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.userRole)) {
            return res.json({ success: false, message: "Not authorized for this action" });
        }
        next();
    }
}

export default authMiddleware;
export { authorizeRoles };