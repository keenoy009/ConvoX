import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    email: { type: String, required: true, unique: true },
    fullName: { type: String, required: true },
    password: { type: String, required: true, minlength: 6 },
    profilePic: { type: String, default: "" },
    bio: String,
}, {
    timestamps: true,
    toJSON: { transform(doc, value) { delete value.password; return value; } },
});

export default mongoose.model("User", userSchema);
