import { Socket } from "socket.io";
import { chatSocketServices } from "./chat.socket.services";






export class ChatEvents {

    sendMessage(socket:Socket){
        socket.on("sendMessage",(data)=>{
            chatSocketServices.sendMessage(socket,data)
        })
    } 

    joinGroup(socket:Socket){
        socket.on("join_room",(data)=>{
            chatSocketServices.joinGroup(socket,data)
        })
    }

    sendGroupMessage(socket : Socket){
        socket.on("sendGroupMessage",(data)=>{
            chatSocketServices.sendGroupMessage(socket,data)
        })
    }
    
}


export default new ChatEvents()