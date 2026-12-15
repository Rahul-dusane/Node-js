import mongoose from "mongoose";

mongoose.connect("mongodb://localhost:27017/userDB")
.catch(err => console.error(err.message));

const userSchema = mongoose.Schema({
    username: String,
    email: String,
    password: String,
    age: Number
});

const userModel = mongoose.model("userDB",userSchema);

export default userModel;