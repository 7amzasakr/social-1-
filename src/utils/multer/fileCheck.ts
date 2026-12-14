import type { NextFunction, Request, Response } from "express"
import { fileTypeFromBuffer, fileTypeFromFile } from "file-type"
import fs from "fs/promises"
import { imageMimeTypes } from "./uploadFile"
import { BadRequestException } from "../errorHandiling/error.class"

type FileCheckOptions = {
    allowedMimeTypes?: string[]
    required?: boolean
}

// no storageType argument anymore:
// - memoryStorage  -> file.buffer
// - diskStorage    -> file.path
// so it works with uploadImage, uploadFile(HARD) and uploadFile(MEMORY) the same way
export const fileCheck = ({allowedMimeTypes = imageMimeTypes,required = false}:FileCheckOptions = {})=>{
    return async (req : Request,res:Response,next : NextFunction)=>{
        const file = req.file

        if(!file){
            if(required){
                throw new BadRequestException("file is required")
            }
            return next()
        }

        const data = file.buffer
            ? await fileTypeFromBuffer(file.buffer)
            : file.path
                ? await fileTypeFromFile(file.path)
                : undefined

        if(!data || !allowedMimeTypes.includes(data.mime)){
            // diskStorage already wrote the file, remove it so rejected files don't stay on the server
            if(file.path){
                await fs.unlink(file.path).catch(()=>{})
            }
            throw new BadRequestException("file type not included")
        }

        // trust the detected type, not the mimetype sent by the client
        file.mimetype = data.mime
        next()
    }
}
