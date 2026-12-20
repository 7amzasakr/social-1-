import z from "zod";
import { GenderEnum } from "./user.types";
import { isObjectId } from "../../utils/validation/validation.utils";



export const signupSchema = {
    body: z.object({
            fullname : z.string(),
            email:z.email(),
            phone: z.string().min(10).max(15),
            password:z.string(),
            age: z.number().optional(),
            gender : z.enum(GenderEnum),
            userName :z.string(),
            bio : z.string().optional(),
            confirmPassword : z.string()
    })
    .refine((arg)=>arg.password == arg.confirmPassword,{error : "password missmatch",
        path : ["password","confirmPassword"]
    }),
    // params:z.strictObject({
    //     name: z.number().optional()
    // })
}

export type signupData = z.infer<typeof signupSchema.body>
//export type signupParams = z.infer<typeof signupScema.params>


export const loginSchema = {
    body: z.object({           
        password:z.string(),
        identifier: z.string()
    })
}

export type loginData = z.infer<typeof loginSchema.body>


export const sendFriendRequestSchema = {
    body :z.strictObject({
        to : isObjectId()
    })
}

export type sendFriendRequestSchema = z.infer<typeof sendFriendRequestSchema.body>





export const sayHelloSchema = z.strictObject({
    name : z.string().min(1)
})