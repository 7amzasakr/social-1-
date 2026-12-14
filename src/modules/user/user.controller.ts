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


const router = Router();
export const routes = {
    base : "/users",
    signup : "/signup",                                             //POST
    login : "/login",                                               //POST
    profile : "/me",                                                //GET,
    confirmEmail : "/confirm-email",                                //POST
    resendOtp : "/resend-otp",                                      //POST
    profileImage : "/profile-image",                                //PATCH
    presigned : "/presigned",                                       //POST
    sendFriendRequest : "/friend-request",                          //POST
    listFriendRequest : "/friend-request",                          //GET
    friendRequestRes : "/friend-request",                           //PATCH
    deleteProfileImage : "/delete-profile-image"                    //DELETE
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

router.post(routes.resendOtp,successRes(
    async(req,res)=>{
        const {email} = req.body
        const {data} = await userServices.resendOtpService({email})
        return {data}
    }
))

router.get(routes.profile,auth,successRes(async(req ,res)=>{
    const {user} = req 
    return {
        data :user as Object
    }
}))

router.patch(
    routes.profileImage,
    auth,
    uploadImage.single("image"),
    successRes(async (req) => {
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

router.patch("/profile-picture",auth,uploadImage.single("image"),async(req,res)=>{
    if(!req.file){
        return res.status(400).json({
            message : "please upload a file"
        })
    }
    const result = await userServices.profileImage(req.file,req.user!.id)

    return res.status(200).json({
        message : "image uploaded successfully",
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