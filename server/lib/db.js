import mongoose from "mongoose";

export async function connectDB() {
    if (!process.env.JWT_SECRET || !process.env.MONGODB_URI) {
        throw new Error("Configure JWT_SECRET and MONGODB_URI in server/.env, or run npm start from the project root for local mode.");
    }
    try {
        await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
    } catch {
        throw new Error("Cannot connect to the configured MongoDB service. Check its address, credentials and network access, or start local mode from the project root.");
    }
}
