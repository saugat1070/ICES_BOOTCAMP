import mongoose from "mongoose";

const taskSchema = new mongoose.Schema({
    type:{
        type:String,
        required:true,

    },
    status:{
        type:String,
        enum:["developer","manager","admin"],
        required:true
    },
    priority:{
        type:Number,
        required:true
    },
    tags:[{
        type:String,
        enum:["urgent","low-priority"],
        required:true
    }],
    assignee:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"user"
    }
},{timestamps:true})

export const taskModel = mongoose.model("task",taskSchema)