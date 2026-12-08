import mongoose from "mongoose";
import connectDB from "./db.js";
import { UserModel } from "./models/user.model.js";


async function main() {
    await connectDB();
    const user = await UserModel.insertMany(users);
    if(!user){
        console.log("User data not inserted");
    }
    await mongoose.disconnect();
}



// for (const user of users){}
// for (let i = 0; i < users.length; i++) {}


// With N+1 query --> admin users
async function mainWithNPlusOne() {
    let roleAdmins = [];
    const users = await UserModel.find(); //--> 1
    for (const user of users) {
        if(user.role === "admin"){
            // roleAdmins.push(user); // --> N
            await UserModel.updateOne({_id:user._id},{$set:{permission:["read","write","delete"]}});
        }
    }
    console.log("Admin users:", roleAdmins);
}

// Without N+1 query
async function mainWithoutNPlusOne() {
    await UserModel.find({
        permission: { $in: ["create","update"]}
    })
}

async function findAllUsers(){
    const users = await UserModel.find();
    console.log("All users id:", users.map(user => user._id));
}
await findAllUsers();
// --> fetch users having permission create and update --> $in 
