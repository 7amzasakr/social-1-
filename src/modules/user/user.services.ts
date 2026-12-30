import type { signupData } from "./user.validation";
import { sendEmail } from "../../utils/email/sendEmail";
import { emailTemplate } from "../../utils/email/emailTemplate";
import { createHash } from "../../utils/security/hach";
import {  resendOtpKey , confirmEmailKey,userSessionJwtIdKey,loginAttemptsKey,loginBlockKey, attemptsKey, forgetPasswordKey } from "../../utils/redis.services";
import { redisClient } from "../../DB/redis.connection";
import { random } from "../../utils/email/createOtp";
import { UserRepo } from "../../DB/repo/user.repo";
import jwt from 'jsonwebtoken'
import { compareHash } from "../../utils/security/hach";
import { FriendRequestEnum, HUser, ProviderEnum } from "./user.types";
import { nanoid } from "nanoid";
import { ACCESS_TOKEN_SECRET, GOOGLE_CLIENT_ID, R2_BUCKET_NAME, REFRESH_TOKEN_SECRET } from "../../config/config";
import type { loginData } from "./user.validation";
import { Types } from "mongoose";
// import { s3Config } from "../../aws/s3.services";
import { FriendRequestRepo } from "../../DB/repo/friendRequest.repo";
import { r2Service } from "../../cloudflare/r2.services";
import { userModel } from "../../DB/models/user.model";
import { BadRequestException, NotFoundException, UnAuthorizedException } from "../../utils/errorHandiling/error.class";
import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import {OAuth2Client} from 'google-auth-library'
import axios from "axios";
import { chatModel } from "../../DB/models/chat.model";

const googleClient = new OAuth2Client(GOOGLE_CLIENT_ID) 

class UserService{
    public name : string = "ahmed"
    private userRepo = new UserRepo()
    private friendRequestRepo = new FriendRequestRepo()
    constructor(){ }


    

    async signupServices(data: signupData){
        const isExist = await this.userRepo.findOne({
            $or : [
                {email :data.email},
                {userName: data.userName}
            ]
        })


        if(isExist){
            const sameEmail = isExist.email === data.email

            // account was created before but the OTP email never arrived (or was never used):
            // send a fresh OTP instead of blocking the user with "already exist"
            if(sameEmail && !isExist.confirmedAt){
                await this.sendConfirmationOtp(isExist)

                return {
                    data : {
                        user : isExist,
                        msg : "account already exists but is not confirmed, a new OTP was sent"
                    }
                }
            }

            throw new BadRequestException(`${sameEmail?"email" : "username"} already exist`)
        }
        const user = await this.userRepo.create({
            fullname: data.fullname,
            email: data.email,
            password : data.password,
            gender: data.gender,
            phone : data.phone,
            bio: data.bio,
            age: data.age,
            userName: data.userName,        
        })

        await this.sendConfirmationOtp(user)

        return {
            data : {
                user
            }
        }
    }

    private async sendConfirmationOtp(user : { _id : Types.ObjectId, email : string }){
        const otp = random(6)

        await redisClient.set(confirmEmailKey(user._id),await createHash(otp),{
            expiration : {
                type : "EX",
                value : 5 * 60
            }
        })

        await redisClient.set(resendOtpKey(user._id),0,{
            expiration : {
                type :"EX",
                value : 60
            }
        })

        await redisClient.del(attemptsKey(user._id))

        await sendEmail({
            to: user.email,
            subject:"confirm email",
            html : emailTemplate({otp,subject:"confirm email"})
        })
    }

    async loginService ({identifier,password}:loginData){
    
        const user = await this.userRepo.findOne({
            $or: [
                { email: identifier },
                { userName: identifier }
            ]
        });

        if (!user) {
            throw new BadRequestException("invalid credentials");
        }
        if(user.provider!==ProviderEnum.system || !user.password){
            throw new BadRequestException("use your provider")
        }

        if(!user.confirmedAt){
            throw new BadRequestException("confirm email first")
        }

        if(user.blockedAt){
            throw new UnAuthorizedException("account is blocked")
        }        

        const blockKey = loginBlockKey(user._id);
        const attemptsKeyRedis = loginAttemptsKey(user._id);

        const isBlocked = await redisClient.get(blockKey);

        if (isBlocked) {
            const ttl = await redisClient.ttl(blockKey);

           throw new UnAuthorizedException(`too many failed attempts, try again after ${Math.max(ttl,0)} seconds`)
        }

        const isPasswordMatch = await compareHash(password, user.password)
        
        if(!isPasswordMatch){

            //throw new BadRequestException("invalid credentials")

        const attempts = await redisClient.incr(attemptsKeyRedis)
            if(attempts === 1){
                await redisClient.expire(attemptsKeyRedis,5*60)
            }

            if(attempts >= 5){
                await redisClient.set(blockKey , "1",{
                    expiration :{
                        type : "EX",
                        value : 5*60,
                    }
                })
                await redisClient.del(attemptsKeyRedis)
                
                throw new UnAuthorizedException("too many failed attempts, try again after 5 minutes")
            }

             throw new BadRequestException("invalid credentials")
        }

        await redisClient.del(attemptsKeyRedis)

        const jwtid = nanoid();


        const accessToken =jwt.sign({
            _id : user._id,
            email :  user.email
            
        },ACCESS_TOKEN_SECRET,{
            expiresIn : "2d",
            jwtid 
        })

        const refreshToken = jwt.sign({
            _id : user._id,
            email : user.email
        },REFRESH_TOKEN_SECRET,{
            expiresIn :"7d",
            jwtid
        })
        await redisClient.set(userSessionJwtIdKey(user._id,jwtid),jwtid,{
            expiration: {
                type : "EX",
                value : 7*24*60*60
            }
        })
        return {
            data  :{
                accessToken,
                refreshToken
            }
        }

        
    }

    async googleLoginService({ token }: { token: string }) {
    const ticket = await googleClient.verifyIdToken({
        idToken: token,
        audience: GOOGLE_CLIENT_ID
    })
    const payload = ticket.getPayload()

    if (!payload?.email || !payload.email_verified) {
        throw new BadRequestException("invalid google account")
    }

    let user = await this.userRepo.findOne({ email: payload.email })

    if (user && user.provider !== ProviderEnum.google) {
        throw new BadRequestException("this email is registered with password, login normally")
    }

    if (!user) {
        user = await this.userRepo.create({
            firstName: payload.given_name ?? "user",
            lastName: payload.family_name ?? "",
            email: payload.email,
            provider: ProviderEnum.google,
            confirmedAt: new Date(),
            ...(payload.picture ? { profileImage: { url: payload.picture } } : {}),
        })
    }

    const jwtid = nanoid()

    const accessToken = jwt.sign(
        { _id: user._id, email: user.email },
        ACCESS_TOKEN_SECRET,
        { expiresIn: "30m", jwtid }
    )
    const refreshToken = jwt.sign(
        { _id: user._id, email: user.email },
        REFRESH_TOKEN_SECRET,
        { expiresIn: "7d", jwtid }
    )

    await redisClient.set(userSessionJwtIdKey(user._id, jwtid), jwtid, {
        expiration: { type: "EX", value: 7 * 24 * 60 * 60 }
    })

    return {
        data: { accessToken, refreshToken }
    }
    }

    async facebookLoginServices({token}:{token : string}){
        if(!token){
                throw new BadRequestException("facebook token is required")
                
        }
        try{
            const {data : result} = await axios.get("https://graph.facebook.com/me",{
                params : {
                    fields : "id,name,email,first_name,last_name",
                    access_token : token
                }
            })

            if(!result.email){
                throw new BadRequestException("facebook account has no email")
            }

            let userData = await this.userRepo.findByEmail(result.email)

        
            if(userData &&userData?.provider !== ProviderEnum.facebook){
                throw new BadRequestException("this email has registered with another provider , login normaly")
            }

            if(!userData){
                userData = await this.userRepo.create({
                    firstName: result.first_name ?? result.name?.split(" ")[0] ?? "user",
                    lastName: result.last_name ?? "user",
                    userName: result.name,
                    email: result.email,
                    provider: ProviderEnum.facebook,
                    confirmedAt: new Date()
                })
            }

            const jwtid = nanoid()

            const accessToken = jwt.sign(
                { _id: userData._id, email: userData.email },
                ACCESS_TOKEN_SECRET,
                { expiresIn: "30m", jwtid }
            )
            const refreshToken = jwt.sign(
                { _id: userData._id, email: userData.email },
                REFRESH_TOKEN_SECRET,
                { expiresIn: "7d", jwtid }
            )

            await redisClient.set(userSessionJwtIdKey(userData._id, jwtid), jwtid, {
                expiration: { type: "EX", value: 7 * 24 * 60 * 60 }
            })

            return {
                data: { accessToken, refreshToken }
            }


        }catch(err){
            console.log("facebook error");
            throw err
        }
    }

    async confirmDataService({email,otp}:{email :string,otp : string}){
        const user = await this.userRepo.findOne({email})
        if(!user){
            throw new NotFoundException("user not found")
        }
        if(user.confirmedAt){
            throw new BadRequestException("email already confirmed")
        }

        const redisKey = confirmEmailKey(user._id)
        const storedOtp = await redisClient.get(redisKey)
        if(!storedOtp){
            throw new BadRequestException("OTP expired or not found, request a new one")
        }
        const isOtpValid = await compareHash(otp,storedOtp)
        if(!isOtpValid){
            const attempts = await redisClient.incr(attemptsKey(user._id))
            if(attempts === 1){
                await redisClient.expire(
                    attemptsKey(user._id),
                    5*60
                )
            }
            if (attempts >= 5) {
                await redisClient.del(redisKey);
                await redisClient.del(attemptsKey(user._id));

                throw new BadRequestException(
                    "too many invalid OTP attempts, request a new one"
                );
            }
            throw new BadRequestException("invalid OTP")

        }
        user.confirmedAt = new Date()
        await user.save()
        await redisClient.del(redisKey);
        await redisClient.del(attemptsKey(user._id));
        await redisClient.del(resendOtpKey(user._id));
        return {
            data : {
                msg :"email confirmed successfully"
            }
        }
    }

    async resendOtpService({email}:{email: string}){
        const user = await this.userRepo.findOne({email})
        if(!user){
            throw new NotFoundException("user not found")
        }
        if(user.confirmedAt){
            throw new BadRequestException("email already confirmed")
        }
        
        const resendKey = resendOtpKey(user._id)
        const resendStatus = await redisClient.get(resendKey)

        if(resendStatus === "1"){
            const ttl = await redisClient.ttl(resendKey)
            
            throw new BadRequestException(
                `please wait ${Math.max(ttl,0)} second before requesting another OTP`
            )
        }

        const otp = random(6)

        await redisClient.set(
            confirmEmailKey(user._id),
            await createHash(otp),
            {
                expiration : {
                    type  :"EX",
                    value : 5*60
                }
            }
        )

        await redisClient.set(resendKey,"1",{
            expiration : {
                type : "EX",
                value :60
            }
        })

        await redisClient.del(attemptsKey(user._id))

        await sendEmail({
            to : user.email,
            subject : "confirm email",
            html : emailTemplate({
                otp,
                subject : "confirm email"
            })
        })
        return {
            data : {
                msg  :"OTP sent successfully"
            }
        }

    }

    async forgetPassSendOtp({email}:{email: string}){
        const user = await this.userRepo.findByEmail(email)

        if(!user){
            return {data:{}}
        }

        const otp = random(6)

        const redisKey = forgetPasswordKey(user._id)

        if(await redisClient.get(redisKey))
            return {data :{}}

        await redisClient.set(redisKey,await createHash(otp),{
            expiration : {
                type : "EX",
                value : 5*60
            }
        })

        await redisClient.del(`${redisKey}:attempts`)

        await sendEmail({
            to : email,
            subject: "forget password",
            html : emailTemplate({
                otp,
                subject :"forget password"
            })
        })
        return {
            data : {}
        }

    }

    async resetPassword({email,otp,password}:{email : string, otp : string,password : string}){
        const user = await this.userRepo.findOne({email :email})

        if(!user){
            throw new NotFoundException("user not found")
        }

        const redisKey = forgetPasswordKey(user._id)
        const hashedOtp = await redisClient.get(redisKey)

        if(!hashedOtp){
            throw new BadRequestException("OTP expired or invalid")
        }

        const isOtpCorrect = await compareHash(
            otp,
            hashedOtp
        )

        const resetAttemptsKey = `${redisKey}:attempts`

        if(!isOtpCorrect){
            const attempts = await redisClient.incr(resetAttemptsKey)
            if(attempts ===1){
                await redisClient.expire(resetAttemptsKey,5*60)
            }
            if(attempts>=5){
                await redisClient.del([redisKey,resetAttemptsKey])
                throw new UnAuthorizedException()
            }
            
            throw new BadRequestException("invalid OTP")
        }

        user.password = password
        await user.save()

        await redisClient.del([redisKey,resetAttemptsKey])
        return {
            data :{}
        }
    }

    async updatePassword({user,oldPassword,newPassword}:{user:HUser,oldPassword : string,newPassword : string}){
        if(user.provider !== ProviderEnum.system || !user.password){
            throw new BadRequestException("this account uses social login, no password to update")
        }

        const password = await compareHash(oldPassword,user.password)
        if(!password){
            throw new BadRequestException("invalid old password")
        }

        if(oldPassword === newPassword){
            throw new BadRequestException("new password must be different from old password")
        }

        user.password = newPassword
        await user.save()
        return {
            data : {
                msg : "password updated successfully"
            }
        }

    }

    async searchUsers({currentId ,search , page =1 , limit =10}:{currentId : string ,search : string , page :number , limit : number}){
        const query = search?.trim()

        if(!query){
            throw new BadRequestException("search query is required")
        }

        const escapedSearch = query.replace(
            /[.*+?^${}()|[\]\\]/g,
            "\\$&"
        )

        const filter = {
            _id : {$ne :new Types.ObjectId(currentId)},
            $or : [
                { firstName : { $regex : escapedSearch, $options : "i" } },
                { lastName : { $regex : escapedSearch, $options : "i" } },
                { userName : { $regex : escapedSearch, $options : "i" } },
                { email : { $regex : escapedSearch, $options : "i" } }
            ]
        }

        const safePage = Math.max(page,1)
        const safeLimit = Math.min(Math.max(limit,1),50)
        const skip = (safePage -1)*safeLimit

        const [users,total] = await Promise.all([
            userModel.find(filter)
            .select("firstName lastName userName profileImage")
            .skip(skip)
            .limit(safeLimit)
            .lean(),

            userModel.countDocuments(filter)
        ])

        return {
            users,
            pagination : {
                total,
                page : safePage,
                limit : safeLimit,
                totalPages : Math.ceil(total/safeLimit)
            }
        }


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

    async sendFriendRequest(from : Types.ObjectId , to:Types.ObjectId){
        const user = await this.userRepo.findOne({
            _id : to
        })
        if(!user){
            throw new NotFoundException("user not found")
        }

        const friendRequest = await this.friendRequestRepo.create({
            from,
            to,
        })

        return {
            data:{
                friendRequest
            }
        }
    }

    async listFriendRequest(userId : Types.ObjectId){
        const friendRequests = await this.friendRequestRepo.find({
            $or :[
                {to:userId},
                {from : userId}
            ],
            status : FriendRequestEnum.pending
        },{
            populate : [
                {
                    path :"from",
                    match :{
                        _id:{
                            $ne:userId
                        }
                    }
                },{
                    path : "to",
                    match : {
                        _id : {$ne : userId}
                    }
                }
            ]
        })
        return {
            data : {
                friendRequests
            }
        }
    }

     async listFriends(userId : Types.ObjectId){
        const friendRequests = await this.friendRequestRepo.find({
            $or :[
                {to:userId},
                {from : userId}
            ],
            status : FriendRequestEnum.accepted
        },{
            populate : [
                {
                    path :"from",
                    match :{
                        _id:{
                            $ne:userId
                        }
                    }
                },{
                    path : "to",
                    match : {
                        _id : {$ne : userId}
                    }
                }
            ]
        })
        const friends = friendRequests.map(ele=>{
            return ele.to || ele.from
        })
        return {
            data : {
                friends
            }
        }
    }

    async friendRequestResponse(userId : Types.ObjectId , friendReq : Types.ObjectId ,status : FriendRequestEnum.accepted | FriendRequestEnum.rejected ){
        const friendRequest = await this.friendRequestRepo.findOne({
            _id : friendReq,
            to : userId
        })
        if(!friendRequest){
            throw new NotFoundException()
        }
        if(friendRequest.status != FriendRequestEnum.pending){
            throw new BadRequestException("friend request not pending")
        }
            
        friendRequest.status = status
        await friendRequest.save()

        return {
            data : {
                friendRequest
            }
        }
    }

    async uploadFile(file : UploadFile){
        const key = await r2Service.uploadFile({
            path : "uploads",
            file
        })

        return {
            key,
            url : r2Service.url(key)
        }

    }
    
    async profileImage( file : UploadFile ,userId : string){
        const key = await r2Service.uploadFile({
            path : `users/${userId}/profile`,
            file
        })

        const url = r2Service.url(key)

        await userModel.findByIdAndUpdate(userId,{
            $set : {
                profileImage : {
                    key,
                    url
                }
            }
        } as never)

        return {
            key,
            url
        }
    }

   async deleteProfileImage(userId: Types.ObjectId) {
        const user = await this.userRepo.findOne({ _id: userId })

        if (!user) throw new NotFoundException("user not found")
        if (!user.profileImage?.key) throw new NotFoundException("profile image not found")

        await r2Service.deleteFiles({ keys: [user.profileImage.key] })

        user.set("profileImage", undefined)
        await user.save()

        return {
            data: { msg: "profile image deleted" }
        }
    }


    async getUserGroups(userId : Types.ObjectId){
        const groups = await chatModel.find({isGroup : true,participant  :{$in : [userId]}})
        return {
            data : {
                groups
            }
        }
    }
}

export const userServices = new UserService()

interface UploadFile{
    buffer : Buffer,
    mimetype:string,
    originalname:string
}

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