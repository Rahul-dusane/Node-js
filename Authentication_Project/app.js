import express from "express"
import cookieParser from "cookie-parser"
import bcrypt from "bcrypt"
import jsonwebtoken from "jsonwebtoken";
// import { JsonWebTokenError } from "jsonwebtoken"

const app = express();

app.use(express.json());
app.use(express.urlencoded({extended: true}));
app.use(cookieParser());

// app.get("/",function(){
//     console.log("hello")
// });

app.get("/",function(req,res){
    bcrypt.genSalt(10,function(err,salt){
        bcrypt.hash("password",salt,function(err,hash){
            console.log(hash);
        })
    })
});

app.get("/compare",function(req,res){
    bcrypt.compare("password","$2b$10$3dCow.Nl9c0Q/e2uLgmgo.AjDIFvBDD9NSn5FxhWmgD9EeJrGXYca",function(err,result){
        console.log(result);
    })
});

app.get("/jwt",function(req,res){
    let token = jsonwebtoken.sign({email: "xyz@gmail.com"},"secret");
    res.cookie("token",token);
    res.send("token has set in cookies .")
});

app.get("/readJWT",function(req,res){
    let data = jsonwebtoken.verify(req.cookies.token,"secret");
    console.log(data);
})

app.listen(3000)