import express from "express";
const app = express();

app.use(function(req,res,next){
    console.log("I am middleware...");
    next();
})

app.get("/",function(req,res){
    res.send("Hello world..");
})

app.use(function(req,res,next){
    console.log("I am second middleware...");
    next();
})

app.get("/profile",function(req,res){
    res.send("How are you ?, I am fine.");
})

app.get("/about",function(req,res,next){
    return next(new Error("Something went wrong..."));
})

app.use(function(req,res,next){
    console.error(err.stack);
    res.status(500).send("Something Broke!");
    next();
})

app.listen(3000)