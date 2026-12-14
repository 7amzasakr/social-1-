import multer, { diskStorage, memoryStorage } from "multer"
import fs from "fs/promises"

export enum StorageTypeEnum {
    HARD , 
    MEMORY
}

export const MAX_FILE_SIZE = 5 * 1024 * 1024

// the real mime type is detected from the file bytes in fileCheck(),
// this list is what fileCheck() accepts
export const imageMimeTypes = [
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/svg+xml',
    'image/webp',
    'image/avif',
    'image/bmp',
    'image/tiff',
    'image/x-icon',
    'image/heic',
    'image/heif',
    'image/apng'
];   

export const uploadFile = ({dest = "general",storageType = StorageTypeEnum.HARD}:{dest ?: string,storageType ?: StorageTypeEnum})=>{

    let storage 
    if(storageType == StorageTypeEnum.HARD){
     storage = diskStorage({
            destination:async(req,file,cb)=>{
                const userId = req.user?._id || ""
                const folderName = `./uploads/${dest}/${userId}`
                try{
                    await fs.access(folderName)
                }catch(error){
                    await fs.mkdir(folderName,{
                        recursive : true
                    })
                }
                cb(null,folderName)
            },
            filename : (req,file,cb)=>{
                const username = req.user?.userName || ""
                const filename = username + "_" + Date.now()+ "_" + file.originalname
                cb(null,filename)
            }
        })
    }else{
        storage = memoryStorage()
    }

    return multer({
        storage,
        limits : {
            fileSize : MAX_FILE_SIZE
        }
    })
}




export const upload = multer({
    storage : multer.memoryStorage(),
    limits : {
        fileSize : MAX_FILE_SIZE
    }
})

// validation is done by fileCheck() after multer,
// because file.mimetype sent by the client can be faked
export const uploadImage = multer({
    storage : multer.memoryStorage(),
    limits : {
        fileSize : MAX_FILE_SIZE
    }
})
