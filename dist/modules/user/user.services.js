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
const user_repo_1 = require("../../DB/repo/user.repo");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const hach_2 = require("../../utils/security/hach");
const user_types_1 = require("./user.types");
const nanoid_1 = require("nanoid");
const config_1 = require("../../config/config");
const mongoose_1 = require("mongoose");
// import { s3Config } from "../../aws/s3.services";
const friendRequest_repo_1 = require("../../DB/repo/friendRequest.repo");
const r2_services_1 = require("../../cloudflare/r2.services");
const user_model_1 = require("../../DB/models/user.model");
const error_class_1 = require("../../utils/errorHandiling/error.class");
const google_auth_library_1 = require("google-auth-library");
const axios_1 = __importDefault(require("axios"));
const chat_model_1 = require("../../DB/models/chat.model");
const googleClient = new google_auth_library_1.OAuth2Client(config_1.GOOGLE_CLIENT_ID);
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
            throw new error_class_1.BadRequestException(`${sameEmail ? "email" : "username"} already exist`);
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
            throw new error_class_1.BadRequestException("invalid credentials");
        }
        if (user.provider !== user_types_1.ProviderEnum.system || !user.password) {
            throw new error_class_1.BadRequestException("use your provider");
        }
        if (!user.confirmedAt) {
            throw new error_class_1.BadRequestException("confirm email first");
        }
        if (user.blockedAt) {
            throw new error_class_1.UnAuthorizedException("account is blocked");
        }
        const blockKey = (0, redis_services_1.loginBlockKey)(user._id);
        const attemptsKeyRedis = (0, redis_services_1.loginAttemptsKey)(user._id);
        const isBlocked = await redis_connection_1.redisClient.get(blockKey);
        if (isBlocked) {
            const ttl = await redis_connection_1.redisClient.ttl(blockKey);
            throw new error_class_1.UnAuthorizedException(`too many failed attempts, try again after ${Math.max(ttl, 0)} seconds`);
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
                throw new error_class_1.UnAuthorizedException("too many failed attempts, try again after 5 minutes");
            }
            throw new error_class_1.BadRequestException("invalid credentials");
        }
        await redis_connection_1.redisClient.del(attemptsKeyRedis);
        const jwtid = (0, nanoid_1.nanoid)();
        const accessToken = jsonwebtoken_1.default.sign({
            _id: user._id,
            email: user.email
        }, config_1.ACCESS_TOKEN_SECRET, {
            expiresIn: "2d",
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
    async googleLoginService({ token }) {
        const ticket = await googleClient.verifyIdToken({
            idToken: token,
            audience: config_1.GOOGLE_CLIENT_ID
        });
        const payload = ticket.getPayload();
        if (!payload?.email || !payload.email_verified) {
            throw new error_class_1.BadRequestException("invalid google account");
        }
        let user = await this.userRepo.findOne({ email: payload.email });
        if (user && user.provider !== user_types_1.ProviderEnum.google) {
            throw new error_class_1.BadRequestException("this email is registered with password, login normally");
        }
        if (!user) {
            user = await this.userRepo.create({
                firstName: payload.given_name ?? "user",
                lastName: payload.family_name ?? "",
                email: payload.email,
                provider: user_types_1.ProviderEnum.google,
                confirmedAt: new Date(),
                ...(payload.picture ? { profileImage: { url: payload.picture } } : {}),
            });
        }
        const jwtid = (0, nanoid_1.nanoid)();
        const accessToken = jsonwebtoken_1.default.sign({ _id: user._id, email: user.email }, config_1.ACCESS_TOKEN_SECRET, { expiresIn: "30m", jwtid });
        const refreshToken = jsonwebtoken_1.default.sign({ _id: user._id, email: user.email }, config_1.REFRESH_TOKEN_SECRET, { expiresIn: "7d", jwtid });
        await redis_connection_1.redisClient.set((0, redis_services_1.userSessionJwtIdKey)(user._id, jwtid), jwtid, {
            expiration: { type: "EX", value: 7 * 24 * 60 * 60 }
        });
        return {
            data: { accessToken, refreshToken }
        };
    }
    async facebookLoginServices({ token }) {
        if (!token) {
            throw new error_class_1.BadRequestException("facebook token is required");
        }
        try {
            const { data: result } = await axios_1.default.get("https://graph.facebook.com/me", {
                params: {
                    fields: "id,name,email,first_name,last_name",
                    access_token: token
                }
            });
            if (!result.email) {
                throw new error_class_1.BadRequestException("facebook account has no email");
            }
            let userData = await this.userRepo.findByEmail(result.email);
            if (userData && userData?.provider !== user_types_1.ProviderEnum.facebook) {
                throw new error_class_1.BadRequestException("this email has registered with another provider , login normaly");
            }
            if (!userData) {
                userData = await this.userRepo.create({
                    firstName: result.first_name ?? result.name?.split(" ")[0] ?? "user",
                    lastName: result.last_name ?? "user",
                    userName: result.name,
                    email: result.email,
                    provider: user_types_1.ProviderEnum.facebook,
                    confirmedAt: new Date()
                });
            }
            const jwtid = (0, nanoid_1.nanoid)();
            const accessToken = jsonwebtoken_1.default.sign({ _id: userData._id, email: userData.email }, config_1.ACCESS_TOKEN_SECRET, { expiresIn: "30m", jwtid });
            const refreshToken = jsonwebtoken_1.default.sign({ _id: userData._id, email: userData.email }, config_1.REFRESH_TOKEN_SECRET, { expiresIn: "7d", jwtid });
            await redis_connection_1.redisClient.set((0, redis_services_1.userSessionJwtIdKey)(userData._id, jwtid), jwtid, {
                expiration: { type: "EX", value: 7 * 24 * 60 * 60 }
            });
            return {
                data: { accessToken, refreshToken }
            };
        }
        catch (err) {
            console.log("facebook error");
            throw err;
        }
    }
    async confirmDataService({ email, otp }) {
        const user = await this.userRepo.findOne({ email });
        if (!user) {
            throw new error_class_1.NotFoundException("user not found");
        }
        if (user.confirmedAt) {
            throw new error_class_1.BadRequestException("email already confirmed");
        }
        const redisKey = (0, redis_services_1.confirmEmailKey)(user._id);
        const storedOtp = await redis_connection_1.redisClient.get(redisKey);
        if (!storedOtp) {
            throw new error_class_1.BadRequestException("OTP expired or not found, request a new one");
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
                throw new error_class_1.BadRequestException("too many invalid OTP attempts, request a new one");
            }
            throw new error_class_1.BadRequestException("invalid OTP");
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
            throw new error_class_1.NotFoundException("user not found");
        }
        if (user.confirmedAt) {
            throw new error_class_1.BadRequestException("email already confirmed");
        }
        const resendKey = (0, redis_services_1.resendOtpKey)(user._id);
        const resendStatus = await redis_connection_1.redisClient.get(resendKey);
        if (resendStatus === "1") {
            const ttl = await redis_connection_1.redisClient.ttl(resendKey);
            throw new error_class_1.BadRequestException(`please wait ${Math.max(ttl, 0)} second before requesting another OTP`);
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
    async forgetPassSendOtp({ email }) {
        const user = await this.userRepo.findByEmail(email);
        if (!user) {
            return { data: {} };
        }
        const otp = (0, createOtp_1.random)(6);
        const redisKey = (0, redis_services_1.forgetPasswordKey)(user._id);
        if (await redis_connection_1.redisClient.get(redisKey))
            return { data: {} };
        await redis_connection_1.redisClient.set(redisKey, await (0, hach_1.createHash)(otp), {
            expiration: {
                type: "EX",
                value: 5 * 60
            }
        });
        await redis_connection_1.redisClient.del(`${redisKey}:attempts`);
        await (0, sendEmail_1.sendEmail)({
            to: email,
            subject: "forget password",
            html: (0, emailTemplate_1.emailTemplate)({
                otp,
                subject: "forget password"
            })
        });
        return {
            data: {}
        };
    }
    async resetPassword({ email, otp, password }) {
        const user = await this.userRepo.findOne({ email: email });
        if (!user) {
            throw new error_class_1.NotFoundException("user not found");
        }
        const redisKey = (0, redis_services_1.forgetPasswordKey)(user._id);
        const hashedOtp = await redis_connection_1.redisClient.get(redisKey);
        if (!hashedOtp) {
            throw new error_class_1.BadRequestException("OTP expired or invalid");
        }
        const isOtpCorrect = await (0, hach_2.compareHash)(otp, hashedOtp);
        const resetAttemptsKey = `${redisKey}:attempts`;
        if (!isOtpCorrect) {
            const attempts = await redis_connection_1.redisClient.incr(resetAttemptsKey);
            if (attempts === 1) {
                await redis_connection_1.redisClient.expire(resetAttemptsKey, 5 * 60);
            }
            if (attempts >= 5) {
                await redis_connection_1.redisClient.del([redisKey, resetAttemptsKey]);
                throw new error_class_1.UnAuthorizedException();
            }
            throw new error_class_1.BadRequestException("invalid OTP");
        }
        user.password = password;
        await user.save();
        await redis_connection_1.redisClient.del([redisKey, resetAttemptsKey]);
        return {
            data: {}
        };
    }
    async updatePassword({ user, oldPassword, newPassword }) {
        if (user.provider !== user_types_1.ProviderEnum.system || !user.password) {
            throw new error_class_1.BadRequestException("this account uses social login, no password to update");
        }
        const password = await (0, hach_2.compareHash)(oldPassword, user.password);
        if (!password) {
            throw new error_class_1.BadRequestException("invalid old password");
        }
        if (oldPassword === newPassword) {
            throw new error_class_1.BadRequestException("new password must be different from old password");
        }
        user.password = newPassword;
        await user.save();
        return {
            data: {
                msg: "password updated successfully"
            }
        };
    }
    async searchUsers({ currentId, search, page = 1, limit = 10 }) {
        const query = search?.trim();
        if (!query) {
            throw new error_class_1.BadRequestException("search query is required");
        }
        const escapedSearch = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const filter = {
            _id: { $ne: new mongoose_1.Types.ObjectId(currentId) },
            $or: [
                { firstName: { $regex: escapedSearch, $options: "i" } },
                { lastName: { $regex: escapedSearch, $options: "i" } },
                { userName: { $regex: escapedSearch, $options: "i" } },
                { email: { $regex: escapedSearch, $options: "i" } }
            ]
        };
        const safePage = Math.max(page, 1);
        const safeLimit = Math.min(Math.max(limit, 1), 50);
        const skip = (safePage - 1) * safeLimit;
        const [users, total] = await Promise.all([
            user_model_1.userModel.find(filter)
                .select("firstName lastName userName profileImage")
                .skip(skip)
                .limit(safeLimit)
                .lean(),
            user_model_1.userModel.countDocuments(filter)
        ]);
        return {
            users,
            pagination: {
                total,
                page: safePage,
                limit: safeLimit,
                totalPages: Math.ceil(total / safeLimit)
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
            throw new error_class_1.NotFoundException("user not found");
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
    async listFriends(userId) {
        const friendRequests = await this.friendRequestRepo.find({
            $or: [
                { to: userId },
                { from: userId }
            ],
            status: user_types_1.FriendRequestEnum.accepted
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
        const friends = friendRequests.map(ele => {
            return ele.to || ele.from;
        });
        return {
            data: {
                friends
            }
        };
    }
    async friendRequestResponse(userId, friendReq, status) {
        const friendRequest = await this.friendRequestRepo.findOne({
            _id: friendReq,
            to: userId
        });
        if (!friendRequest) {
            throw new error_class_1.NotFoundException();
        }
        if (friendRequest.status != user_types_1.FriendRequestEnum.pending) {
            throw new error_class_1.BadRequestException("friend request not pending");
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
        const key = await r2_services_1.r2Service.uploadFile({
            path: "uploads",
            file
        });
        return {
            key,
            url: r2_services_1.r2Service.url(key)
        };
    }
    async profileImage(file, userId) {
        const key = await r2_services_1.r2Service.uploadFile({
            path: `users/${userId}/profile`,
            file
        });
        const url = r2_services_1.r2Service.url(key);
        await user_model_1.userModel.findByIdAndUpdate(userId, {
            $set: {
                profileImage: {
                    key,
                    url
                }
            }
        });
        return {
            key,
            url
        };
    }
    async deleteProfileImage(userId) {
        const user = await this.userRepo.findOne({ _id: userId });
        if (!user)
            throw new error_class_1.NotFoundException("user not found");
        if (!user.profileImage?.key)
            throw new error_class_1.NotFoundException("profile image not found");
        await r2_services_1.r2Service.deleteFiles({ keys: [user.profileImage.key] });
        user.set("profileImage", undefined);
        await user.save();
        return {
            data: { msg: "profile image deleted" }
        };
    }
    async getUserGroups(userId) {
        const groups = await chat_model_1.chatModel.find({ isGroup: true, participant: { $in: [userId] } });
        return {
            data: {
                groups
            }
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
