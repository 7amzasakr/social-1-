import { GraphQLFieldResolver } from "graphql"
import { graphQlAuth } from "../../../middlewares/auth.middlewares"
import { graphQlValidation } from "../../../middlewares/validation.middleware"
import { sayHelloSchema } from "../user.validation"


class UserGQLServices {

   
    async getProfile(_ : any,__ : any,ctx : {authorization :string}){
        const {authorization} = ctx
        const  {user} = await graphQlAuth(authorization)
        return user
    }
    
}


export default new UserGQLServices()