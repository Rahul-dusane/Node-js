import express from 'express';
import cookieParser from 'cookie-parser';

const app = express();

app.use(express.json());
app.use(express.urlencoded({extended: true}));
app.use(cookieParser());

app.get("/",function(req,res){
    res.cookie("age","28",{httpOnly: true})
    res.send("Cookies are sent ...")
});

app.get("/read",function(req,res){
    res.send(req.cookies.age);
    console.log(req.cookies.age);
})

app.listen(3000);