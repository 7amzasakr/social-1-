import { model, Schema, type HydratedDocument } from "mongoose";
import {GenderEnum, ProviderEnum, RoleEnum, type IUser} from "../../modules/user/user.types"
import { decryption, encryption } from "../../utils/security/encryption";
import { createHash } from "../../utils/security/hach";

const userSchema = new Schema<IUser>({
    firstName: {
        type : String,
        required : true,
        min : 2,
        max : 50
    },
    lastName : {
        type:String,
        required:true,
        min : 2,
        max : 50
    },
    email :{
        type : String,
        required : true,
        unique :true
    },
    password :{
        type : String,
        required : function (this:IUser){
            return this.provider == ProviderEnum.system?true:false
        }
    },
    phone :{
        type : String,
        set(value:string){
            //return "0"
            return encryption(value)
        },
        get(value:string){
            if(!value) return value
            try{
                return decryption(value)
            }catch{
                // value may already be decrypted when a populated user is serialized
                return value
            }
        }
    },
    age:Number,
    profileImage : {
       key:{ type : String},
       url: {type : String}
    },
    gender :{
        type : Number,
        enum : GenderEnum
    },
    provider :{
        type : Number,
        enum : ProviderEnum,
        default : ProviderEnum.system
    },
    role :{
        type : Number,
        enum : RoleEnum,
        default : RoleEnum.user
    },
    bio : String,
    userName: {
        type: String,
        required : function(this:IUser){
            return this.provider == ProviderEnum.system ? true : false
        },
        //uniqe : true
    },
    confirmedAt:{
        type :Date
    },
    blockedAt : Date,
    deletedAt:{
        type : Date
    }

},{
    timestamps : true,
        strict  :true,
        strictQuery  :true,
        optimisticConcurrency : true,
        toJSON: {
            virtuals : true,
            getters : true,
            transform(doc,ret){
                delete (ret as IUser &{id?:string}).id
                delete ret.password
                return ret
            }
        },
        toObject : {
            virtuals  : true,
            getters  :true,
            transform(doc,ret){
                delete (ret as IUser &{id?:string}).id
                return ret
            }
        },
        virtuals : {
            fullname : {
                get(this:IUser){
                    return this.firstName+" "+this.lastName
                },
                set(this :HydratedDocument<IUser>,value: string){
                    const [firstName,lastName] = value.split(" ") 
                    if(!firstName || !lastName){
                        throw new Error("in-valid fullname")
                    }
                    this.set("firstName",firstName)
                    this.set("lastName",lastName)
                }
            }
        }
})

userSchema.pre(["save","updateOne","deleteOne"],{document : true,query : false},async function(){
    // console.log(this.password);
    // console.log(this.isNew);
    // console.log(this.isDirectModified);
    
    if(this.isNew || this.isModified("password")){
        if(this.password){
            this.password = await createHash(this.password)
        }
    }
    
})

userSchema.pre(["findOne","find","findOneAndUpdate","findOneAndDelete"],function(){
   // console.log();
    const query = this.getQuery()

    // console.log({
    //     ...query,deletedAt : {
    //         $exists : false
    //     }
    // });

    this.setQuery({
        ...query,
        deletedAt: {
            $exists: false
        }
    })
})




// userSchema.post("findOne",function(){
//     this.setQuery({
//         deletedAt : {
//             $exists : true
//         }
//     })    
// })




export const userModel = model<IUser>("User",userSchema)