import express from "express";
import path from "path";
import cookieParser from "cookie-parser";
import fs from "fs";

const app = express();

app.use(express.json());
app.use(express.urlencoded({extends:true}));

app.use(cookieParser());

app.use(express.static(path.join(import.meta.dirname, 'public')))
app.set("view engine","ejs")

// app.get("/",function(req,res){
//     res.render("Index")
// });

app.get("/",function(req,res){
    fs.readdir("./files",function(error,files){
        res.render("Index",{files:files})
    })
})

app.post("/create", function(req,res){
    console.log(req.body)
    fs.writeFile(`./files/${req.body.title.split(' ').join('')}.txt`,req.body.discription,function(err){
        if(err) res.status(500).send(err.message)
         res.redirect("/")
    })
})

app.get("/files/:filename",function(req,res){
    fs.readFile(`./files/${req.params.filename}`,"utf-8",function(err,data){
        // console.log(data)
        res.render("show",{filename:req.params.filename,data:data})
    })
})

app.get("/edit/:filename",function(req,res){
    res.render("edit",{filename:req.params.filename});
});

app.post("/edit",function(req,res){
    fs.rename(`./files/${req.body.previous_title}`,`./files/${req.body.new_title}`,function(err){
        res.redirect("/");
    });    
})

app.get("/profile/:username",function(req,res){
    console.log(req.params.username)
    res.send("kevu chale che ... " + req.params.username)
})

app.get("/author/:name/:age",function(req,res){
    console.log(req.params.username)
    res.send(`name: ${req.params.name}  age: ${req.params.age}\n`)
})  

app.listen(3000,function(){
    console.log("Its running .")
})
