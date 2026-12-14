import { GetObjectCommand, ObjectCannedACL, PutObjectCommand, S3Client } from "@aws-sdk/client-s3"
import {REGION ,ACCESS_KEY_ID,SECRET_ACCESS_KEY,BUCKET_NAME ,APPLICATION_NAME}from "../config/config"
import { nanoid } from "nanoid"
import { BadRequestException } from "../utils/errorHandiling/error.class"
import { Upload } from "@aws-sdk/lib-storage"
import { createReadStream, rm } from "fs"
import {resolve} from "path"
import { getSignedUrl } from "@aws-sdk/s3-request-presigner"
class S3Config {
    private S3Client : S3Client 

    constructor(){
        this.S3Client = new S3Client({
            region : REGION,
            credentials : {
                accessKeyId : ACCESS_KEY_ID,
                secretAccessKey : SECRET_ACCESS_KEY
            }
        })
    }

    private Key(path: string , name ?: string){
        return `${APPLICATION_NAME}/${nanoid(10)}-${path}`
    }


    async uploadFile(
        {
            Bucket = BUCKET_NAME,
            path = "public",
            file,
            ACL = ObjectCannedACL.private
        }: {
            Bucket?:string,
            path?: string,
            file : Express.Multer.File,
            ACL : ObjectCannedACL
        }
    ){
        const command = new PutObjectCommand({
            Bucket,
            Key:this.Key(path),
            ACL,
            Body : file.buffer,
            ContentType : file.mimetype
        })
        await this.S3Client.send(command)
        if(!command.input.Key){
            throw new BadRequestException("file interrupted")
        }
        return command.input.Key
    }

    async uploadFiles(
        {
            Bucket = BUCKET_NAME,
            path = "public",
            files,
            ACL = ObjectCannedACL.private
        }:{
            Bucket?:string,
            path?: string,
            files : Express.Multer.File[],
            ACL : ObjectCannedACL
        }
    ){
        const keys:string[] = []
        for (const file of files) {
            const key = await this.uploadFile({
                Bucket,
                path,
                ACL,
                file
            })
            keys.push(key)
        }
        return keys
    }

     async getFile(
        {
            Bucket = BUCKET_NAME,
            Key,
        }: {
            Bucket?:string,
            Key : string
        }
    ){
        const command = new GetObjectCommand({
            Bucket,
            Key,
            
        })
        return await this.S3Client.send(command)
    }

    async uploadLargeFile(
        {
            Bucket = BUCKET_NAME,
            path = "public",
            file,
            ACL = ObjectCannedACL.private,
            partSize = 5
        }: {
            Bucket?:string,
            path?: string,
            file : Express.Multer.File,
            ACL : ObjectCannedACL,
            partSize ?: number
        }
    ){
        const upload = new Upload({
            client : this.S3Client,
            params :{
                Bucket,
                Key : this.Key(path,file.originalname),
                Body : createReadStream(file.path),
                ContentType : file.mimetype ,
                ACL,
            },
            partSize : partSize *1024 *1024,

        })
        upload.on("httpUploadProgress",(progress)=>{
            console.log("large file upload progress is => ",progress);
        })

        const result = await upload.done()
        if(!result.Key){
            throw new BadRequestException("file inerrupted")
        }
        const rmPath = resolve(file.path)

        rm(rmPath,()=>{ })

        return result.Key
    }

    async createPresignedURL({
        Bucket = BUCKET_NAME,
        path = "public",
        filename,
        ContentType,
        expiresIn = 30
    }:{
        Bucket ?: string,
        path ?: string,
        filename : string,
        ContentType : string,
        expiresIn ?: number
    }){
        const key = this.Key(path,filename)
        const command = new PutObjectCommand({
            Bucket : BUCKET_NAME,
            Key : key,
            ContentType
        })
        const url = await getSignedUrl(this.S3Client,command,{
            expiresIn
        })
        return {
            url,
            key : command.input.Key
        }
    }

}

// export default new S3Config

export const s3Config = new S3Config()