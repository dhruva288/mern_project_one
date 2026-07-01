import express from 'express';

import {emailCheckController, forgotPasswordController,loginController,logoutController, refreshTokenController, resetPasswordController, signupController,verifyEmailController} from "@/controllers/auth.controller.js"
import { protectedRoute } from '@/middleware/auth.middleware.js';

const router = express.Router();

router.post('/signup',signupController);
router.post('/verify-email',verifyEmailController);
router.post('/login',loginController);
router.post('/logout',logoutController);

// check
router.post('/email-check',emailCheckController);
router.post('/forgot-password',forgotPasswordController);
router.get('/refresh-token',refreshTokenController)

// need to implement
router.post('/reset-password',protectedRoute,resetPasswordController);


export default router;