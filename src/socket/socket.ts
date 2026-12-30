import { Server  as HttpServer } from "http";
import { Server } from "socket.io";
import { redisClient } from "../DB/redis.connection";
import { decodeToken } from "../middlewares/auth.middlewares";
import { userSocketsKey } from "../utils/redis.services";
import ChatEvents from "../modules/chat/chat.events";
import chatGateway from "../modules/chat/chat.gateway";


let io: Server

export const initIo = (httpServer : HttpServer)=>{
    

    io = new Server(httpServer,{
        cors :{
            origin:"*"
        }
    });

    io.use(async(socket,next)=>{
        try{
            const {user} = await decodeToken({authorization : socket.handshake.auth?.accessToken})
            socket.user = user
            next()
        }catch(err){
            next(err instanceof Error ? err : new Error("unauthorized"))
        }
    })
    onConnection()
    return io 
} 

const addUserSocket = async(socketId : string,userSockets : string[],userId : string)=>{
    userSockets.push(socketId)
    await redisClient.set(userSocketsKey(userId),JSON.stringify(userSockets))
}

const removeUserSocket = async(socketId : string,userSockets : string[],userId : string)=>{
    userSockets = userSockets.filter(ele => ele != socketId)
    await redisClient.set(userSocketsKey(userId),JSON.stringify(userSockets))

}

const onConnection = ()=>{
    io.on("connection",async (socket)=>{
        const userId = socket.user!._id.toString()
        const userSockets =  JSON.parse(await redisClient.get(userSocketsKey(userId)) as string || "[]")
        //const userSockets = connectedSockets.get(userId)||[]

        addUserSocket(socket.id,userSockets,userId)

        chatGateway.register(socket)
        socket.on("sendMessage",(data)=>{
            console.log({data});
            
        })

        socket.on("disconnect",()=>{
            removeUserSocket(socket.id,userSockets,userId)

        })
    })
}