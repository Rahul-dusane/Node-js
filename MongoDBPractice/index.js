import express from "express";
import userModel from "./userModel.js";

const app = express();

app.get("/",function(req,res){
    res.send("Database Connect Sucessfully...");
});

app.get("/create",async function(req,res){
    let createUser = await userModel.create({
        name:"xyz",
        email:"xyz@gmail.com"
    })
    console.log(createUser)
    res.send(createUser);
})

app.get("/read", async function(req,res){
    let readUser = await userModel.find();
    console.log(readUser);
    res.send(readUser);
})

app.get("/delete", async function(req,res){
    let deleteUser = await userModel.deleteMany({
        name:"xyz"
    });
    console.log(deleteUser);
    res.send(deleteUser)
})

app.get("/update", async function(req,res){
    let updateUser = await userModel.findOneAndUpdate({name:"xyz"},{name:"mno"},{name:true});
    res.send(updateUser);
})

app.listen(3000);