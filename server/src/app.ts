import express from 'express';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';

import connectDB from './config/db.js';

import authRouter from './routes/auth.route.js'

dotenv.config();
const app = express();

connectDB();
app.use(express.json());
app.use(cookieParser())
app.use('/auth', authRouter);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
})