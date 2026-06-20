import express from 'express';

import {emailCheckController, forgotPasswordController, resetPasswordController, signupController,verifyEmailController} from "@/controllers/auth.controller.js"

const router = express.Router();

router.post('/signup',signupController);
router.post('/verify-email',verifyEmailController);

// need to implement
router.post('/email-check',emailCheckController);
router.post('/forgot-password',forgotPasswordController);
router.post('/reset-password',resetPasswordController);


export default router;