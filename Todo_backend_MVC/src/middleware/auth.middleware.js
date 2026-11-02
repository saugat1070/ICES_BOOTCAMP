import jwt from "jsonwebtoken";
import { Env } from "../config/env.config.js";
import UserModel from "../models/user.model.js";
// controller and middleware
/* 

- userle aafno header token pathaucha
 - token lai timle decrypt garchau
 - payload lai verify garchau (user chai hamro existing user ho ki nai vanera)
 - user chai valid user ho vane next() le agadi jana dincha, if valid haina vane k garcha teslai tei nira rokdincha

 */

// Bearer <token>
export async function authMiddleware(req, res, next){
    const bearerToken = req.headers.authorization;
    // logic
    const token = bearerToken.split(" ")[0] === "Bearer" ? bearerToken.split(" ")[1] : bearerToken // Bearer <token> --> [Bearer, <token>]

    if(!token){
        return res.status(401).json({message: "Unauthorized, please provide a valid token"});
    }

    const decodedPayload = jwt.verify(token, Env.jwtSecretKey);
    console.log("Decrypted Payload: ", decodedPayload);

    const user = await UserModel.findOne({_id: decodedPayload._id});

    if(!user){
        return res.status(401).json({message: "Unauthorized, user not found"});
    }

    // attach user to request object
    req.user = {
        _id: user._id,
        email: user.email,
        role: user.role
    }  // password lai chai attach nagarne, security ko lagi

    console.log("User attached to request: ", req.user);

    next();


}