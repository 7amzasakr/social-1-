import { Router } from "express";
import { userServices } from "./user.services";
import { successRes } from "../../utils/success.res";
import { auth } from "../../middlewares/auth.middlewares";
import { StorageTypeEnum, upload, uploadFile, uploadImage } from "../../utils/multer/uploadFile";
import { BadRequestException, NotFoundException } from "../../utils/errorHandiling/error.class";
import { Types } from "mongoose";
import { sendFriendRequestSchema } from "./user.validation";
import { validation } from "../../middlewares/validation.middleware";
import { HUser } from "./user.types";
import { fileCheck } from "../../utils/multer/fileCheck";


const router = Router();
export const routes = {
    base : "/users",
    signup : "/signup",                                             //POST
    login : "/login",                                               //POST
    loginWithGoogle : "/login-with-gmail",                          //POST
    loginWithFacebook : "/login-with-facebook",                     //POST
    profile : "/me",                                                //GET,
    confirmEmail : "/confirm-email",                                //POST
    resendOtp : "/resend-otp",                                      //POST
    profileImage : "/profile-image",                                //PATCH
    presigned : "/presigned",                                       //POST
    sendFriendRequest : "/friend-request",                          //POST
    listFriendRequest : "/friend-request",                          //GET
    friendRequestRes : "/friend-request",                           //PATCH
    deleteProfileImage : "/delete-profile-image",                   //DELETE
    forgetPassword : "/forget-password",                            //PATCH 
    resetPassword : "/reset-password",                              //PATCH
    updatePassword : "/update-password",                            //PATCH
    search : "/search",                                              //GET
    listFriends : "/friends",
    logout: "/logout",                          // POST
}
 
router.post(routes.signup,successRes(async(req,res)=>{
    const {body} = req
    const {data} = await userServices.signupServices(body)
    
    return { 
        data
    }
}))

router.post(routes.confirmEmail,successRes(async(req , res)=>{
    const {email, otp} = req.body 
    const {data} = await userServices.confirmDataService({
        email,
        otp
    })
    return {data}
}))

router.post(routes.login,successRes(
    async(req,res)=>{
        const {identifier,password} =  req.body
        const {data} = await userServices.loginService({identifier,password})
        return {
            data,

        }
    }
))

router.post(routes.loginWithGoogle,successRes(
    async (req,res)=>{
        const { token } = req.body
        const { data } = await userServices.googleLoginService({ token })
        return {
            data
        }
    }
))

router.post(routes.loginWithFacebook,successRes(
    async (req,res)=>{
        const { token } = req.body
        const { data } = await userServices.facebookLoginServices({ token })
        return {
            data
        }
    }
))


router.post(routes.resendOtp,successRes(
    async(req,res)=>{
        const {email} = req.body
        const {data} = await userServices.resendOtpService({email})
        return {data}
    }
))

router.patch(routes.forgetPassword,successRes(
    async (req,res)=>{
        const {email} = req.body
        const { data } = await userServices.forgetPassSendOtp({ email })
        return {
            data
        }
    }
))

router.patch(routes.resetPassword,successRes(
    async(req,res)=>{
        const {email,otp,password} = req.body
        const {data} = await userServices.resetPassword({email,otp,password})
        return {data}
    }
))

router.patch(routes.updatePassword,auth,successRes(
    async (req,res)=>{
        const {oldPassword,newPassword}=req.body
        const {data} = await userServices.updatePassword({user : req.user!,oldPassword,newPassword})
        return {
            data
        }
    }
))

router.get(routes.search,auth,successRes(
    async (req,res)=>{
        const { name, page, limit } = req.query;

        const data = await userServices.searchUsers({
            currentId : req.user!._id.toString(),
            search : String(name ?? ""),
            page : Math.max(Number(page) || 1, 1),
            limit : Math.min(Math.max(Number(limit) || 10, 1), 50)
        });
        return {
            data
        }
    }
))





router.get(routes.profile,auth,successRes(async(req ,res)=>{
    const {user} = req 
    const {data} = await userServices.getUserGroups(user?._id as Types.ObjectId)
    return {
        data :{user : user as Object,
            groups : data.groups

        }
    }
}))

router.patch(routes.profileImage,auth,uploadImage.single("image"),fileCheck(),successRes(async (req) => {
        if (!req.file) {
            throw new BadRequestException("image is required")
        }
        if (!req.user) {
            throw new NotFoundException("user not found")
        }

        const data = await userServices.profileImage(req.file, req.user._id.toString())

        return { data }
    })
)

// router.post(routes.presigned,auth,successRes(
//     async (req , res)=>{
//         const {data} = await userServices.presignerCreate(req.body.filename,req.body.contentType,req.user?._id as Types.ObjectId)
//         return {
//             data
//         }
//     }
// ))

router.route(routes.sendFriendRequest)
    .post(auth,
        validation(sendFriendRequestSchema),
        successRes(async(req,res)=>{

            const {data} = await userServices.sendFriendRequest(req.user?._id as Types.ObjectId,req.body.to)

            return {
                data
            }
        })
    )
    .get(auth,successRes(
        async (req,res)=>{
            const {data} = await userServices.listFriendRequest(req.user?._id as Types.ObjectId)

            return {
                data 
            }
        }
    ))
    .patch(auth,successRes(
        async (req,res)=>{
            const userId = req.user?._id as Types.ObjectId
            const {friendReq,status}= req.body
            const {data} = await userServices.friendRequestResponse(userId,friendReq,status)

            return {
                data 
            }
        
        }
    ))

router.get(routes.listFriends,auth,successRes(
    async(req,res)=>{
        const {data} = await userServices.listFriends(req.user?._id as Types.ObjectId);

        return {data}
    }
))


router.post("/upload",upload.single("file"),async(req ,res)=>{
    if(!req.file ){
        return res.status(400).json({
            message : "please upload a file"
        })
    }

    const result = await userServices.uploadFile(req.file)

    return res.status(200).json({
        message : "file upload successfully",
        data : result
    })

})

router.delete(routes.deleteProfileImage,auth,successRes(
    async (req,res)=>{
        const {data} =await userServices.deleteProfileImage(req.user!._id)
        return {
            data
        }
    }
))

export default router