import {Types} from "mongoose"

interface IUser {
    _id: Types.ObjectId;
    userName: string;
    email:string;
    password: string;
    isEmailVerified: boolean;
    isMfaEnabled: boolean;
    roleId: Types.ObjectId;
    failedLoginAttempts: number;
    lockUntil?: Date;
    passwordChangedAt: Date;
    emailVerificationToken: String;
    emailVerificationExpires: Date;
    createdAt: Date;
    updatedAt: Date;    
}

interface ISession {
    userId: Types.ObjectId;
    deviceInfo: string;
    ipAddress: string;
    refreshTokenHash: string;
    expiresAt: Date;
    lastUsedAt: Date
}

interface IAuditLog {
    userId?: Types.ObjectId;
    action: string;
    ipAddress: string;
    userAgent: string;
    metaData: Record<string, any>;
    createdAt: Date;
}

export type { IUser, ISession, IAuditLog }