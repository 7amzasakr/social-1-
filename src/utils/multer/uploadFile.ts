import multer, { diskStorage, memoryStorage } from "multer"
import fs from "fs/promises"

export enum StorageTypeEnum {
    HARD , 
    MEMORY
}

export const uploadFile = ({dest = "/general",storageType = StorageTypeEnum.HARD}:{dest ?: string,storageType ?: StorageTypeEnum})=>{

    let storage 
    if(storageType == StorageTypeEnum.HARD){
     storage = diskStorage({
        //destination : "./uploads/"+dest,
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
        storage
    })
}





export const upload = multer({
    storage : multer.memoryStorage(),
    limits : {
        fileSize : 5 * 1024 * 1024
    }
})

export const uploadImage = multer({
    storage : multer.memoryStorage(),
    limits : {
        fileSize : 5 *1024 * 1024
    },
    fileFilter:(req,file,cb)=>{
        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ]

        if(!allowedTypes.includes(file.mimetype)){
            return cb(new Error("only images are allowed"))
        }
        cb(null, true)
    }

})