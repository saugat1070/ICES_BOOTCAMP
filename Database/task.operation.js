import connectDB from "./db.js";
import { taskModel } from "./models/task.model.js";
import { ObjectId } from "bson";

const tasks = [
  { type: "bug-fix",        status: "developer", priority: 1, tags: ["urgent"],                 assignee: new ObjectId("6b17df7cc9c298b4fca26f34") },
  { type: "feature",        status: "developer", priority: 3, tags: ["low-priority"],           assignee: new ObjectId("6b17df7cc9c298b4fca26f35") },
  { type: "code-review",    status: "manager",   priority: 2, tags: ["urgent"],                 assignee: new ObjectId("6b17df7cc9c298b4fca26f36") },
  { type: "deployment",     status: "admin",     priority: 1, tags: ["urgent"],                 assignee: new ObjectId("6b17df7cc9c298b4fca26f37") },
  { type: "documentation",  status: "developer", priority: 5, tags: ["low-priority"],           assignee: new ObjectId("6b17df7cc9c298b4fca26f38") },
  { type: "testing",        status: "developer", priority: 3, tags: ["urgent", "low-priority"], assignee: new ObjectId("6b17df7cc9c298b4fca26f39") },
  { type: "sprint-planning",status: "manager",   priority: 2, tags: ["urgent"],                 assignee: new ObjectId("6b17df7cc9c298b4fca26f3a") },
  { type: "user-management",status: "admin",     priority: 4, tags: ["low-priority"],           assignee: new ObjectId("6b17df7cc9c298b4fca26f3b") },
  { type: "refactor",       status: "developer", priority: 4, tags: ["low-priority"],           assignee: new ObjectId("6b17df7cc9c298b4fca26f3c") },
  { type: "security-audit", status: "admin",     priority: 1, tags: ["urgent"],                 assignee: new ObjectId("6b17df7cc9c298b4fca26f3d") },
  { type: "bug-fix",        status: "developer", priority: 2, tags: ["urgent"],                 assignee: new ObjectId("6b17df7cc9c298b4fca26f35") },
  { type: "report",         status: "manager",   priority: 3, tags: ["low-priority"],           assignee: new ObjectId("6b17df7cc9c298b4fca26f36") },
  { type: "database-backup",status: "admin",     priority: 2, tags: ["urgent"],                 assignee: new ObjectId("6b17df7cc9c298b4fca26f37") },
  { type: "feature",        status: "developer", priority: 1, tags: ["urgent"],                 assignee: new ObjectId("6b17df7cc9c298b4fca26f3c") },
  { type: "client-meeting", status: "manager",   priority: 5, tags: ["low-priority"],           assignee: new ObjectId("6b17df7cc9c298b4fca26f34") },
];

async function seedTasks(){
    await connectDB();
    const task = await taskModel.insertMany(tasks)
    if(!task){
        console.log("Task data not inserted");
    }
}

seedTasks().catch((err)=>{
    console.error("Error seeding tasks:", err);
    process.exit(1);
})
