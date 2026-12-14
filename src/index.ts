import express, { type NextFunction, type Request, type Response } from "express"
import userRouter,{routes as userRoutes} from "./modules/user/user.controller"
import postRouter,{routes as postRoutes} from "./modules/post/post.controller"
import { PORT } from "./config/config"
import { DBConnection } from "./DB/mongo.connection"
import { userModel } from "./DB/models/user.model"
// // import s3Services from "./aws/s3.services"
// import { promisify } from "node:util"
// import { pipeline } from "node:stream"
import morgan from "morgan"
import { IError } from "./utils/errorHandiling/error.tyoes"
import { GraphQLInt, GraphQLObjectType, GraphQLSchema, GraphQLString } from "graphql"
import {createHandler} from "graphql-http/lib/use/express"
// const createWritePipe = promisify(pipeline)


const app = express()
app.use(express.json())
DBConnection()
app.use(morgan("dev"))


app.get("/",(req,res,next)=>{
    res.status(200).json({
        msg : "social media app"
    })
})



app.get("/hooks",async(req,res)=>{
    const user = new userModel({
        fullname : "hamza aa",
        email :"a@gmail.com",
        password : "asfv",
        userName: "jkmng",
        phone : "0441"
    })

    await user.save()
    res.json({msg:"Done q"})
    // const data = await user.save()
    // res.json({data})

    
})

app.use(userRoutes.base,userRouter)
app.use(postRoutes.base,postRouter)
// app.use("/uploads",express.static("./uploads"))


const schema = new GraphQLSchema({
    query : new GraphQLObjectType({
        name : "Query",
        fields : {

            hello : {
                type : GraphQLString,
                resolve : ()=>{
                    return "hello"
                }
            },
            name : {
                type : GraphQLInt,
                resolve : ()=>{
                    return 10
                }
            }
        }
    }),
    mutation : new GraphQLObjectType({
        name : "Mutation",
        fields : {
            login : {
                type:GraphQLString,
                resolve : ()=>{
                    return "hello from mutation"
                }
            }
        }
    })
})


app.all("/graphQl",createHandler({
    schema
}))





//_____________________________________AWS___________________________________


// app.get("/uploads/*keys",async(req,res)=>{
//     const path = req.params.keys.join("/")
//     const {Body} = await s3Services.getFile({Key:path})
//     return createWritePipe(Body as NodeJS.ReadableStream,res)
// })





app.use((err:IError,req:Request,res:Response,next:NextFunction)=>{
    res.status(err.statusCode || 500).json({
        msg:err.message,
        statusCode : err.statusCode
    })
})

app.listen(PORT,()=>{
   console.log("server is running on port ",PORT);    
})