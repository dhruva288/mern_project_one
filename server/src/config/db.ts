import dns from 'node:dns';
import mongoose from "mongoose";

dns.setServers(['8.8.8.8', '8.8.4.4']);
const connectDB = async () => {
    try {
        const db = process.env.MONGODB_URI;
      
        if (db) {
            const conn = mongoose.connect(db);
            
        }
        
    } catch (error) {
        console.log(`Database connection error ${error}`)
        process.exit(1);
    }
}

export default connectDB;