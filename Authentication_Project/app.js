import express from "express"
import cookieParser from "cookie-parser"
import bcrypt from "bcrypt"
import path from "path";
import jsonwebtoken from "jsonwebtoken";
import userModel from "./models/userModel.js";

const app = express();

app.set("view engine", "ejs");
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(import.meta.dirname, "public")));

app.get("/", function (req, res) {
    res.render("index.ejs");
});

app.get("/bcrypt", function (req, res) {
    bcrypt.genSalt(10, function (err, salt) {
        bcrypt.hash("password", salt, function (err, hash) {
            console.log(hash);
        })
    })
});

app.get("/compare", function (req, res) {
    bcrypt.compare("password", "$2b$10$3dCow.Nl9c0Q/e2uLgmgo.AjDIFvBDD9NSn5FxhWmgD9EeJrGXYca", function (err, result) {
        console.log(result);
    })
});

app.get("/jwt", function (req, res) {
    let token = jsonwebtoken.sign({ email: "xyz@gmail.com" }, "secret");
    res.cookie("token", token);
    res.send("token has set in cookies .")
});

app.get("/readJWT", function (req, res) {
    let data = jsonwebtoken.verify(req.cookies.token, "secret");
    console.log(data);
});

app.post("/create", (req, res) => {
    try {
        let { username, email, password, age } = req.body;
        bcrypt.genSalt(10,(err,salt) => {
            bcrypt.hash(password, salt, async (err, hash) => {
                if(err){
                    throw new Error("Somthing went wrong : ",err)
                }
                let createUser = await userModel.create({
                    username,
                    email,
                    password: hash,
                    age
                });

                let token = jsonwebtoken.sign({email},"Secrate_key");
                res.cookie("token",token);
                res.send(createUser);
            })
        });
    } catch (err) {
        console.error("Error : ", err.message);
    }
});

app.get("/login",async (req,res) => {  
    try{        
        let data = jsonwebtoken.verify(req.cookies.token, "Secrate_key");      
        
        let user = await userModel.findOne({email:data.email});
        if(!user){
            res.render("login.ejs");
        }else{
            res.send(`Hello ${user.username}...`)            
        }
    }catch(err){
        console.error("Error : ", err.message);
    }
});

app.post("/login", async (req,res) => {
    try{
        let user = await userModel.findOne({email: req.body.email});
        if(!user){
            return res.send("Somthing went wrong..!");
        }else{            
            bcrypt.compare(req.body.password, user.password, (err, result) => {
                if(err){
                    res.send("Password Is Incorrect..");
                }
                if(result){
                    res.send("You Are Logged In .");
                }else{
                    let token = jsonwebtoken.sign({email:req.body.email}, "Secrate_key");
                    res.cookie("token", token);
                }
            })
        }
    }catch(err){
        console.error("Error : ", err.message);
    }
})

app.listen(3000)