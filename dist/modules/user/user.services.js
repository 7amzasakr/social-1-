"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.userServices = void 0;
const sendEmail_1 = require("../../utils/email/sendEmail");
const emailTemplate_1 = require("../../utils/email/emailTemplate");
const hach_1 = require("../../utils/security/hach");
const redis_services_1 = require("../../utils/redis.services");
const redis_connection_1 = require("../../DB/redis.connection");
const createOtp_1 = require("../../utils/email/createOtp");
const error_handel_1 = require("../../utils/security/error.handel");
const user_repo_1 = require("../../DB/repo/user.repo");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const hach_2 = require("../../utils/security/hach");
const user_types_1 = require("./user.types");
const nanoid_1 = require("nanoid");
const config_1 = require("../../config/config");
// import { s3Config } from "../../aws/s3.services";
const friendRequest_repo_1 = require("../../DB/repo/friendRequest.repo");
const node_crypto_1 = require("node:crypto");
const client_s3_1 = require("@aws-sdk/client-s3");
const cloudflare_config_1 = require("../../cloudflare/cloudflare.config");
const user_model_1 = require("../../DB/models/user.model");
class UserService {
    name = "ahmed";
    userRepo = new user_repo_1.UserRepo();
    friendRequestRepo = new friendRequest_repo_1.FriendRequestRepo();
    constructor() { }
    async signupServices(data) {
        const isExist = await this.userRepo.findOne({
            $or: [
                { email: data.email },
                { userName: data.userName }
            ]
        });
        if (isExist) {
            const sameEmail = isExist.email === data.email;
            // account was created before but the OTP email never arrived (or was never used):
            // send a fresh OTP instead of blocking the user with "already exist"
            if (sameEmail && !isExist.confirmedAt) {
                await this.sendConfirmationOtp(isExist);
                return {
                    data: {
                        user: isExist,
                        msg: "account already exists but is not confirmed, a new OTP was sent"
                    }
                };
            }
            throw new error_handel_1.BadRequestException(`${sameEmail ? "email" : "username"} already exist`);
        }
        const user = await this.userRepo.create({
            fullname: data.fullname,
            email: data.email,
            password: data.password,
            gender: data.gender,
            phone: data.phone,
            bio: data.bio,
            age: data.age,
            userName: data.userName,
        });
        await this.sendConfirmationOtp(user);
        return {
            data: {
                user
            }
        };
    }
    async sendConfirmationOtp(user) {
        const otp = (0, createOtp_1.random)(6);
        await redis_connection_1.redisClient.set((0, redis_services_1.confirmEmailKey)(user._id), await (0, hach_1.createHash)(otp), {
            expiration: {
                type: "EX",
                value: 5 * 60
            }
        });
        await redis_connection_1.redisClient.set((0, redis_services_1.resendOtpKey)(user._id), 0, {
            expiration: {
                type: "EX",
                value: 60
            }
        });
        await redis_connection_1.redisClient.del((0, redis_services_1.attemptsKey)(user._id));
        await (0, sendEmail_1.sendEmail)({
            to: user.email,
            subject: "confirm email",
            html: (0, emailTemplate_1.emailTemplate)({ otp, subject: "confirm email" })
        });
    }
    async loginService({ identifier, password }) {
        const user = await this.userRepo.findOne({
            $or: [
                { email: identifier },
                { userName: identifier }
            ]
        });
        if (!user) {
            throw new error_handel_1.BadRequestException("invalid credentials");
        }
        if (user.provider !== user_types_1.ProviderEnum.system || !user.password) {
            throw new error_handel_1.BadRequestException("use your provider");
        }
        if (!user.confirmedAt) {
            throw new error_handel_1.BadRequestException("confirm email first");
        }
        if (user.blockedAt) {
            throw new error_handel_1.UnAuthorizedException("account is blocked");
        }
        const blockKey = (0, redis_services_1.loginBlockKey)(user._id);
        const attemptsKeyRedis = (0, redis_services_1.loginAttemptsKey)(user._id);
        const isBlocked = await redis_connection_1.redisClient.get(blockKey);
        if (isBlocked) {
            const ttl = await redis_connection_1.redisClient.ttl(blockKey);
            throw new error_handel_1.UnAuthorizedException(`too many failed attempts, try again after ${Math.max(ttl, 0)} seconds`);
        }
        const isPasswordMatch = await (0, hach_2.compareHash)(password, user.password);
        if (!isPasswordMatch) {
            //throw new BadRequestException("invalid credentials")
            const attempts = await redis_connection_1.redisClient.incr(attemptsKeyRedis);
            if (attempts === 1) {
                await redis_connection_1.redisClient.expire(attemptsKeyRedis, 5 * 60);
            }
            if (attempts >= 5) {
                await redis_connection_1.redisClient.set(blockKey, "1", {
                    expiration: {
                        type: "EX",
                        value: 5 * 60,
                    }
                });
                await redis_connection_1.redisClient.del(attemptsKeyRedis);
                throw new error_handel_1.UnAuthorizedException("too many failed attempts, try again after 5 minutes");
            }
            throw new error_handel_1.BadRequestException("invalid credentials");
        }
        await redis_connection_1.redisClient.del(attemptsKeyRedis);
        const jwtid = (0, nanoid_1.nanoid)();
        const accessToken = jsonwebtoken_1.default.sign({
            _id: user._id,
            email: user.email
        }, config_1.ACCESS_TOKEN_SECRET, {
            expiresIn: "30m",
            jwtid
        });
        const refreshToken = jsonwebtoken_1.default.sign({
            _id: user._id,
            email: user.email
        }, config_1.REFRESH_TOKEN_SECRET, {
            expiresIn: "7d",
            jwtid
        });
        await redis_connection_1.redisClient.set((0, redis_services_1.userSessionJwtIdKey)(user._id, jwtid), jwtid, {
            expiration: {
                type: "EX",
                value: 7 * 24 * 60 * 60
            }
        });
        return {
            data: {
                accessToken,
                refreshToken
            }
        };
    }
    async confirmDataService({ email, otp }) {
        const user = await this.userRepo.findOne({ email });
        if (!user) {
            throw new error_handel_1.NotFoundException("user not found");
        }
        if (user.confirmedAt) {
            throw new error_handel_1.BadRequestException("email already confirmed");
        }
        const redisKey = (0, redis_services_1.confirmEmailKey)(user._id);
        const storedOtp = await redis_connection_1.redisClient.get(redisKey);
        if (!storedOtp) {
            throw new error_handel_1.BadRequestException("OTP expired or not found, request a new one");
        }
        const isOtpValid = await (0, hach_2.compareHash)(otp, storedOtp);
        if (!isOtpValid) {
            const attempts = await redis_connection_1.redisClient.incr((0, redis_services_1.attemptsKey)(user._id));
            if (attempts === 1) {
                await redis_connection_1.redisClient.expire((0, redis_services_1.attemptsKey)(user._id), 5 * 60);
            }
            if (attempts >= 5) {
                await redis_connection_1.redisClient.del(redisKey);
                await redis_connection_1.redisClient.del((0, redis_services_1.attemptsKey)(user._id));
                throw new error_handel_1.BadRequestException("too many invalid OTP attempts, request a new one");
            }
            throw new error_handel_1.BadRequestException("invalid OTP");
        }
        user.confirmedAt = new Date();
        await user.save();
        await redis_connection_1.redisClient.del(redisKey);
        await redis_connection_1.redisClient.del((0, redis_services_1.attemptsKey)(user._id));
        await redis_connection_1.redisClient.del((0, redis_services_1.resendOtpKey)(user._id));
        return {
            data: {
                msg: "email confirmed successfully"
            }
        };
    }
    async resendOtpService({ email }) {
        const user = await this.userRepo.findOne({ email });
        if (!user) {
            throw new error_handel_1.NotFoundException("user not found");
        }
        if (user.confirmedAt) {
            throw new error_handel_1.BadRequestException("email already confirmed");
        }
        const resendKey = (0, redis_services_1.resendOtpKey)(user._id);
        const resendStatus = await redis_connection_1.redisClient.get(resendKey);
        if (resendStatus === "1") {
            const ttl = await redis_connection_1.redisClient.ttl(resendKey);
            throw new error_handel_1.BadRequestException(`please wait ${Math.max(ttl, 0)} second before requesting another OTP`);
        }
        const otp = (0, createOtp_1.random)(6);
        await redis_connection_1.redisClient.set((0, redis_services_1.confirmEmailKey)(user._id), await (0, hach_1.createHash)(otp), {
            expiration: {
                type: "EX",
                value: 5 * 60
            }
        });
        await redis_connection_1.redisClient.set(resendKey, "1", {
            expiration: {
                type: "EX",
                value: 60
            }
        });
        await redis_connection_1.redisClient.del((0, redis_services_1.attemptsKey)(user._id));
        await (0, sendEmail_1.sendEmail)({
            to: user.email,
            subject: "confirm email",
            html: (0, emailTemplate_1.emailTemplate)({
                otp,
                subject: "confirm email"
            })
        });
        return {
            data: {
                msg: "OTP sent successfully"
            }
        };
    }
    // async presignerCreate(filename : string , contentType : string , userId : string|Types.ObjectId){
    //     const {key, url}= await s3Config.createPresignedURL({
    //         filename,
    //         ContentType : contentType,
    //         path : `presigned/${userId}/profileImage`
    //     })
    //     return {
    //         data : {
    //             key ,
    //             url
    //         }
    //     }
    // }
    async sendFriendRequest(from, to) {
        const user = await this.userRepo.findOne({
            _id: to
        });
        if (!user) {
            throw new error_handel_1.NotFoundException("user not found");
        }
        const friendRequest = await this.friendRequestRepo.create({
            from,
            to,
        });
        return {
            data: {
                friendRequest
            }
        };
    }
    async listFriendRequest(userId) {
        const friendRequests = await this.friendRequestRepo.find({
            $or: [
                { to: userId },
                { from: userId }
            ],
            status: user_types_1.FriendRequestEnum.pending
        }, {
            populate: [
                {
                    path: "from",
                    match: {
                        _id: {
                            $ne: userId
                        }
                    }
                }, {
                    path: "to",
                    match: {
                        _id: { $ne: userId }
                    }
                }
            ]
        });
        return {
            data: {
                friendRequests
            }
        };
    }
    async friendRequestResponse(userId, friendReq, status) {
        const friendRequest = await this.friendRequestRepo.findOne({
            _id: friendReq,
            to: userId
        });
        if (!friendRequest) {
            throw new error_handel_1.NotFoundException();
        }
        if (friendRequest.status != user_types_1.FriendRequestEnum.pending) {
            throw new error_handel_1.BadRequestException("friend request not pending");
        }
        friendRequest.status = status;
        await friendRequest.save();
        return {
            data: {
                friendRequest
            }
        };
    }
    async uploadFile(file) {
        const fileKey = `${(0, node_crypto_1.randomUUID)()}-${file.originalname}`;
        const command = new client_s3_1.PutObjectCommand({
            Bucket: config_1.R2_BUCKET_NAME,
            Key: fileKey,
            Body: file.buffer,
            ContentType: file.mimetype
        });
        return {
            key: fileKey,
            url: `${config_1.R2_PUBLIC_URL}/${fileKey}`
        };
    }
    async profilePic(file, userId) {
        const extension = file.originalname.split(".").pop();
        const fileKey = `${(0, node_crypto_1.randomUUID)()}-${file.originalname}.${extension}`;
        const command = new client_s3_1.PutObjectCommand({
            Bucket: config_1.R2_BUCKET_NAME,
            Key: fileKey,
            Body: file.buffer,
            ContentType: file.mimetype
        });
        await cloudflare_config_1.r2.send(command);
        await user_model_1.userModel.findByIdAndUpdate(userId, {
            profilePicture: {
                key: fileKey,
                url: `${config_1.R2_PUBLIC_URL}/${fileKey}`
            }
        });
        return {
            key: fileKey,
            url: `${config_1.R2_PUBLIC_URL}/${fileKey}`
        };
    }
}
exports.userServices = new UserService();
// export const uploadFile = async (file : UploadFile)=>{
//     const fileKey = `${randomUUID}-${file.originalname}`
//     const command = new PutObjectCommand({
//         Bucket : R2_BUCKET_NAME,
//         Key : fileKey,
//         Body : file.buffer,
//         ContentType : file.mimetype
//     })
//     await r2.send(command)
//     return {
//         key : fileKey,
//         url : `${R2_PUBLIC_URL}/${fileKey}`
//     }
// }
// export const profilePic = async (file : UploadFile ,userId : string)=>{
//     const extension = file.originalname.split(".").pop()
//     const fileKey = `${randomUUID}-${file.originalname}.${extension}`
//     const command = new PutObjectCommand({
//         Bucket : R2_BUCKET_NAME,
//         Key : fileKey,
//         Body : file.buffer,
//         ContentType : file.mimetype
//     })
//     await r2.send(command)
//     await UserModel.findByIdAndUpdate(userId,{
//         profilePicture : {
//             key : fileKey,
//             url : `${R2_PUBLIC_URL}/${fileKey}`
//         }
//     })
//     return {
//         key : fileKey,
//         url : `${R2_PUBLIC_URL}/${fileKey}`
//     }
// }
// const status = {
//     pending : ["processing","canceled"],
//     processing  :["delivery"],
//     delivery : ["delivered"],
//     delivered : [],
//     canceled : []
// }
