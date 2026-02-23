import { connect } from "mongoose";
const dbCOnnection = () => {
    connect(process.env.MONGO_URI)
    .then(() => {
      console.log("dbConnection");
    })
    .catch((err) => {
      console.log(err);
    });
};
export { dbCOnnection };
