const mongoose = require("mongoose");
const dotenv = require("dotenv");
const User = require("./models/User");

// 1. Load your Environment Variables (to get the Database URL)
dotenv.config();

// 2. Connect to Database
mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log("✅ Connected to Database...");
        makeMeAdmin();
    })
    .catch((err) => console.log("❌ DB Error:", err));

const makeMeAdmin = async () => {
    try {
        // 👇 REPLACE THIS EMAIL WITH YOUR SIGNUP EMAIL
        const myEmail = "suyashrawat05@gmail.com";

        // Find the user
        const user = await User.findOne({ email: myEmail });

        if (!user) {
            console.log(`❌ User with email ${myEmail} not found!`);
            process.exit();
        }

        // Update isAdmin to true
        user.isAdmin = true;
        await user.save();

        console.log(`🎉 SUCCESS! User '${user.username}' is now an ADMIN.`);
        console.log("👉 Go log out and log back in to see the Admin Panel.");

        process.exit();
    } catch (error) {
        console.log(error);
        process.exit();
    }
};