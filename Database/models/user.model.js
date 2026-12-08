import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    name:{
        type:String,
        required:true,

    },
    email:{
        type:String,
        required:true,
        unique:true
    },
    role:{
        type:String,
        required:true
    },
    permission:[{
        type:String,
        required:true
    }]
},{timestamps:true})

export const UserModel = mongoose.model("user",userSchema)
