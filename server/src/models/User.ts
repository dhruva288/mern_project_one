import mongoose from "mongoose";
import bcrypt from "bcryptjs";

enum UserRole {
  ADMIN = 'admin',
  USER = 'user',
  GUEST = 'guest'
}

const {Schema} = mongoose;

const userSchema = new Schema({
    userName: {type: String,required: true},
    email: {type: String,required: true},
    password: {type: String,required: true},
    isEmailVerified: {type: Boolean, default: false},
    isMfaEnabled: {type: Boolean, default: false},
    roleId: {type: String,enum: Object.values(UserRole),default: UserRole.USER,required: true},
    failedLoginAttempts: {type: Number,default: 0},
    lockUntil: Date,
    passwordChangedAt: Date,
    emailVerificationToken: String,
    emailVerificationExpires: Date

});

userSchema.methods.comparePassword = async function (passwordToCheck: string) {
     try {
        return await bcrypt.compare(passwordToCheck, this.password)
     } catch (error) {
        throw new Error('Password verification failed')
     }
}

export const User = mongoose.model('user',userSchema);