import type { NextFunction, Request, Response } from "express";
    
interface handlerRet <T = Object>{
    data?: Object,
    status?:number,
    msg?:string
}
export const successRes =
     <T = Object> (
        handler : (req:Request,res:Response,next ?: NextFunction)
        => Promise<handlerRet<T>> | handlerRet<T>
    )=>{
        return async (req:Request,res:Response,next : NextFunction)=>{
            const {data = {},msg="Done",status = 200} = await handler(req,res,next)
            return res.status(status).json({
                data,
                msg,
                status,
                timestamp : new Date(Date.now())
            })
    }
}