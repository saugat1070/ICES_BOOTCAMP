import mongoose from "mongoose";
import { config } from "./config.js";

export default async function connectDB() {
    await mongoose.connect(config.databaseUrl,{
        maxPoolSize: 10,
        connectTimeoutMS: 10000,
        maxAdaptiveRetries: 5,
    })
    console.log("MongoDB connected successfully");
    // event listeners for connection events
    mongoose.connection.on("connected",()=>{
        console.log("MongoDB connected successfully");
    })
    mongoose.connection.on("error",(err)=>{
        console.error("MongoDB connection error:", err);
    })
    mongoose.connection.on("disconnected",()=>{
        console.log("MongoDB disconnected");
    })
    mongoose.connection.on("reconnect",()=>{
        console.log("MongoDB Trying to reconnect...");
    })
}

connectDB().catch((err)=>{
    console.error("MongoDB connection error:", err);
    process.exit(1);
})