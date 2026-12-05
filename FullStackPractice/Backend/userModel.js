import mongoose from "mongoose";

mongoose.connect(`mongodb://localhost:27017/user`)
.catch(err => console.log("Error In Connection : " , err));

const userSchema = mongoose.Schema({
    name:String,
    email:String
});

const userModel = mongoose.model("user",userSchema);

export default userModel;