
import  mongoose from "mongoose"
export const connect_db = async()=>{
    try {
        const mongourl =  process.env.Database_URl
        if(!mongourl){
            console.log('mongourl is missing');
            return;
        }
        await mongoose.connect(mongourl)
        console.log("mongodb connect success fully");
    }
    catch(error){
        console.log('database connection error', error)
    }
}
