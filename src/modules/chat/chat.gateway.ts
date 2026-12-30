import { Socket } from "socket.io";
import chatEvents from "./chat.events";





class  ChatGateWay {


    register(socket : Socket){
        chatEvents.sendMessage(socket)
        chatEvents.joinGroup(socket)
        chatEvents.sendGroupMessage(socket)

    }
}

export default new ChatGateWay()