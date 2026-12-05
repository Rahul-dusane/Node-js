import mongoose from "mongoose";

mongoose.connect(`mongodb://mongodb:27017/user`)
.catch(err => console.error("Connection error : ", err));

const userSchema = mongoose.Schema({
    name:String,
    email:String
});

const userModel = mongoose.model("user",userSchema);

export default userModel