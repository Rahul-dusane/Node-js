import express from "express";
import cors from "cors";
import userModel from "./userModel.js";
import mongoose from "mongoose";

const app = express();

const PORT = process.env.PORT || 3000;

const MONGO_URI =
    process.env.MONGO_URI || "mongodb://localhost:27017/user";

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({extended:true}));


app.get("/",function(req,res){
    res.send("Database connected ..");
    console.log("Database connected ..")
});

app.post("/create", async function(req,res){ 
    try{        
        let createUser = await userModel.create({
            name:`${req.body.name}`,
            email:`${req.body.email}`
        });
        res.send(createUser)
    }catch(err){
        res.status(500).json({error: err.message});
    }    
});

app.get("/read",async function(req,res){
    try{
        let readUser = await userModel.find();
        console.log(readUser)
        res.send(readUser);
    }catch(err){
        res.status(500).json({error: err.message});
    }
});

app.put("/update",async function(req,res){
    try{
        let updateUser = await userModel.findOneAndUpdate({name:`${req.body.name}`},{name:`${req.body.replace}`},{new:true});
        res.send(updateUser);
    }catch(err){
        res.status(500).json({error: err.message});
    }
});

app.delete("/delete/:id",async function(req,res){
    try{
        let deleteUser = await userModel.findByIdAndDelete(req.params.id);
        res.send(deleteUser);
    }catch(err){
        res.status(500).json({error: err.message});
    }
});

async function startServer(){
    try{
        await mongoose.connect(MONGO_URI);

        console.log("MongoDB Connected Successfully");

        app.listen(PORT,"0.0.0.0",function(){
            console.log(`server running on port ${PORT}`);
        });
    }catch(error){
        console.error("MongoDB Connection Failed:", error.message);
        process.exit(1);
    }
}

startServer();
